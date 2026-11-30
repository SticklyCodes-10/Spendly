// Settings: theme, display name, storage status, onboarding replay and preference reset. All controls are functional.
import { h } from '../utils/dom.js';
import { APP, DB_CONFIG, NAME_MAX_LENGTH } from '../config.js';
import { appStore } from '../core/appState.js';
import { updatePreference, resetPreferences } from '../core/actions.js';
import { navigate } from '../core/router.js';
import { storage } from '../storage/storageService.js';
import { Card, CardHeader, Chip, Button, Segmented } from '../ui/components.js';
import { showToast, confirmDialog } from '../ui/feedback.js';

const STORAGE_LABEL = { initializing: 'Starting…', ready: 'Working', error: 'Unavailable' };
const STORAGE_TONE = { initializing: undefined, ready: 'secondary', error: 'error' };

function notifyResult(result, successMessage) {
  if (!result.ok) showToast(result.error, { tone: 'error' });
  else if (!result.saved) showToast('Applied, but it couldn’t be saved on this device.', { tone: 'error' });
  else if (successMessage) showToast(successMessage);
}

export function SettingsScreen() {
  const state = () => appStore.getState();

  /* ---- Appearance ---- */
  const themeControl = Segmented({
    label: 'Theme',
    value: state().preferences.theme,
    options: [
      { value: 'light', label: 'Light', icon: 'sun' },
      { value: 'dark', label: 'Dark', icon: 'moon' },
      { value: 'system', label: 'System', icon: 'phone' }
    ],
    onChange: async (value) => notifyResult(await updatePreference('theme', value))
  });
  const appearance = Card(
    { variant: 'elevated', label: 'Appearance' },
    CardHeader({ title: 'Appearance', icon: 'sun', tone: 'primary' }),
    themeControl,
    h('p', { class: 'field__hint', style: null }, 'System follows your device’s light/dark setting.')
  );

  /* ---- Currency ---- */
  const currencies = ['USD','EUR','GBP','LKR','INR','AUD','CAD','SGD','AED','JPY','NZD','CHF'];
  const financeKey = 'spendly.finance.v1';
  let financeData = {};
  try { financeData = JSON.parse(localStorage.getItem(financeKey) || '{}') || {}; } catch { financeData = {}; }
  const currencySelect = h('select', {
    class: 'input',
    id: 'reporting-currency',
    'aria-describedby': 'currency-hint',
    onChange: async (event) => {
      const nextCurrency = event.target.value;
      let current = {};
      try { current = JSON.parse(localStorage.getItem(financeKey) || '{}') || {}; } catch { current = {}; }
      const previous = currencies.includes(current.baseCurrency) ? current.baseCurrency : 'USD';
      if (nextCurrency === previous) return;
      const converter = h('a', {
        href: 'https://www.xe.com/currencyconverter/',
        target: '_blank',
        rel: 'noopener noreferrer'
      }, 'XE Currency Converter');
      const warning = h('span', {},
        'Changing your reporting currency does not convert amounts already saved in Spendly. Before continuing, use ',
        converter,
        ' to convert your existing balances, goals and budgets, then update those amounts manually. Your transaction history will keep its saved numeric values.'
      );
      const confirmed = await confirmDialog({
        title: 'Before changing currency',
        body: warning,
        confirmLabel: 'Change currency'
      });
      if (!confirmed) {
        event.target.value = previous;
        return;
      }
      try {
        current.baseCurrency = nextCurrency;
        localStorage.setItem(financeKey, JSON.stringify(current));
        window.dispatchEvent(new Event('spendly:finance'));
        showToast(`Reporting currency changed to ${nextCurrency}`);
      } catch {
        event.target.value = previous;
        showToast('Currency could not be saved on this device.', { tone: 'error' });
      }
    }
  }, ...currencies.map(code => h('option', { value: code, selected: code === (currencies.includes(financeData.baseCurrency) ? financeData.baseCurrency : 'USD') }, code)));
  const currencyCard = Card(
    { variant: 'elevated', label: 'Currency' },
    CardHeader({ title: 'Currency', icon: 'wallet', tone: 'primary' }),
    h('label', { class: 'field', for: 'reporting-currency' },
      h('span', { class: 'field__label' }, 'Default reporting currency'),
      currencySelect
    ),
    h('p', { class: 'field__hint', id: 'currency-hint' }, 'New users start with US dollars (USD). You can change this at any time; Spendly will warn you before switching.')
  );

  /* ---- Profile ---- */
  const nameInput = h('input', {
    class: 'input',
    id: 'display-name',
    type: 'text',
    maxlength: NAME_MAX_LENGTH,
    autocomplete: 'nickname',
    placeholder: 'e.g. Sam',
    value: state().preferences.displayName,
    'aria-describedby': 'name-hint name-error'
  });
  const nameError = h('p', { class: 'field__error', id: 'name-error', role: 'alert' });
  const nameForm = h(
    'form',
    {
      class: 'stack',
      novalidate: true,
      onSubmit: async (event) => {
        event.preventDefault();
        const result = await updatePreference('displayName', nameInput.value);
        if (!result.ok) {
          nameError.textContent = result.error;
          nameInput.setAttribute('aria-invalid', 'true');
          nameInput.focus();
          return;
        }
        nameError.textContent = '';
        nameInput.removeAttribute('aria-invalid');
        nameInput.value = result.value;
        notifyResult(result, result.value ? 'Name saved' : 'Name cleared');
      }
    },
    h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'display-name' }, 'What should we call you?'), nameInput, h('p', { class: 'field__hint', id: 'name-hint' }, `Optional · up to ${NAME_MAX_LENGTH} characters · stays on this device`), nameError),
    Button({ label: 'Save name', variant: 'tonal', type: 'submit' })
  );
  const profile = Card({ variant: 'elevated', label: 'Profile' }, CardHeader({ title: 'Profile', icon: 'sparkle', tone: 'tertiary' }), nameForm);

  /* ---- Storage ---- */
  const dbChip = h('span', { class: 'list-row__value' });
  const dbDetail = h('span', { class: 'list-row__value' }, `${DB_CONFIG.name} · v${DB_CONFIG.version}`);
  const netValue = h('span', { class: 'list-row__value' });
  const checkButton = Button({
    label: 'Run storage check',
    variant: 'tonal',
    icon: 'refresh',
    onClick: async () => {
      checkButton.disabled = true;
      try {
        const info = await storage.healthCheck();
        appStore.setState({ storageStatus: 'ready' });
        showToast(`Storage OK (v${info.version})`);
      } catch (error) {
        appStore.setState({ storageStatus: 'error' });
        showToast('Storage check failed. Data may not be saved.', { tone: 'error' });
      } finally {
        checkButton.disabled = false;
      }
    }
  });
  const storageCard = Card(
    { variant: 'elevated', label: 'Storage' },
    CardHeader({ title: 'Storage & offline', icon: 'database', tone: 'secondary' }),
    h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'Local database'), dbChip),
    h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'Schema'), dbDetail),
    h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'Connection'), netValue),
    h('div', { class: 'button-stack' }, checkButton)
  );

  /* ---- Onboarding & reset ---- */
  const dataCard = Card(
    { variant: 'outlined', label: 'Reset' },
    CardHeader({ title: 'Welcome & reset', icon: 'refresh', tone: 'primary' }),
    h('p', { class: 't-muted' }, 'Replay the welcome tour, or restore theme, name and welcome status to their defaults.'),
    h(
      'div',
      { class: 'button-stack' },
      Button({
        label: 'Replay welcome',
        variant: 'tonal',
        icon: 'sparkle',
        onClick: async () => {
          await updatePreference('onboarded', false);
          navigate('welcome');
        }
      }),
      Button({
        label: 'Reset preferences',
        variant: 'danger',
        icon: 'trash',
        onClick: async () => {
          const confirmed = await confirmDialog({
            title: 'Reset preferences?',
            body: 'This restores the theme, your name and the welcome tour to their defaults. It can’t be undone.',
            confirmLabel: 'Reset',
            danger: true
          });
          if (!confirmed) return;
          const result = await resetPreferences();
          if (!result.saved) showToast('Reset, but couldn’t update device storage.', { tone: 'error' });
          navigate('welcome');
        }
      })
    )
  );

  /* ---- About ---- */
  const about = Card(
    { label: 'About' },
    CardHeader({ title: 'About Spendly', icon: 'info', tone: 'secondary' }),
    h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'Version'), h('span', { class: 'list-row__value' }, APP.version)),
    h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'App ID'), h('span', { class: 'list-row__value' }, APP.id)),
    h('p', { class: 't-small t-muted' }, 'Spendly is not a bank. It never connects to accounts or cards, needs no login, and keeps everything on your device.')
  );

  const el = h('div', { class: 'screen' }, appearance, currencyCard, profile, storageCard, dataCard, about);

  /* ---- Live updates ---- */
  const paint = (s) => {
    themeControl.setValue(s.preferences.theme);
    dbChip.replaceChildren(Chip({ label: STORAGE_LABEL[s.storageStatus], tone: STORAGE_TONE[s.storageStatus] }));
    netValue.textContent = s.online ? 'Online (not required)' : 'Offline — all good';
  };
  paint(state());
  el.destroy = appStore.subscribe(paint);
  return el;
}
