// Welcome / onboarding: 3 steps. Final step lets the user pick a theme and (optionally) a name.
import { h } from '../utils/dom.js';
import { APP, NAME_MAX_LENGTH } from '../config.js';
import { appStore } from '../core/appState.js';
import { updatePreference } from '../core/actions.js';
import { navigate } from '../core/router.js';
import { validatePreference } from '../utils/validate.js';
import { Button, Segmented } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { showToast } from '../ui/feedback.js';

const STEPS = [
  { icon: 'wallet', tone: 'primary', title: APP.tagline, body: 'Spendly helps you understand where your money goes — at your own pace, in your own way.' },
  { icon: 'lock', tone: 'secondary', title: 'Private by design', body: 'Everything stays on this device. No account, no bank connection, no cloud. You enter it, you own it.' },
  { icon: 'sparkle', tone: 'tertiary', title: 'Make it yours', body: 'Pick a look and tell us what to call you. You can change both later in Settings.' }
];

export function WelcomeScreen() {
  const root = h('div', { class: 'onboarding' });
  const lastIndex = STEPS.length - 1;
  let step = 0;
  let name = appStore.getState().preferences.displayName;
  let busy = false;

  async function finish() {
    if (busy) return;
    const checked = validatePreference('displayName', name);
    if (!checked.ok) {
      const error = root.querySelector('#welcome-name-error');
      const input = root.querySelector('#welcome-name');
      if (error) error.textContent = checked.error;
      input?.setAttribute('aria-invalid', 'true');
      input?.focus();
      return;
    }
    busy = true;
    const nameResult = await updatePreference('displayName', checked.value);
    const doneResult = await updatePreference('onboarded', true);
    busy = false;
    if (!nameResult.saved || !doneResult.saved) showToast('Your choices couldn’t be saved on this device.', { tone: 'error' });
    navigate('home');
  }

  function go(next, { focus = true } = {}) {
    step = next;
    render();
    if (focus) root.querySelector('h1')?.focus();
  }

  function render() {
    const data = STEPS[step];
    const isLast = step === lastIndex;

    const top = h(
      'div',
      { class: 'onboarding__top' },
      h('div', { class: 'onboarding__brand' }, h('img', { src: 'assets/icon.svg', alt: '' }), 'Spendly'),
      !isLast && Button({ label: 'Skip', variant: 'text', ariaLabel: 'Skip to final step', onClick: () => go(lastIndex) })
    );

    const art = h(
      'div',
      { class: 'onboarding__art is-switching', 'aria-hidden': 'true' },
      h('span', { class: 'onboarding__sat onboarding__sat--1' }),
      h('span', { class: 'onboarding__sat onboarding__sat--2' }),
      h('span', { class: 'onboarding__sat onboarding__sat--3' }),
      h('div', { class: `blob blob--${data.tone} onboarding__blob` }, icon(data.icon))
    );

    const content = h('div', { class: 'onboarding__content' }, h('h1', { class: 't-display', tabindex: '-1' }, data.title), h('p', { class: 't-body t-muted' }, data.body));

    if (isLast) {
      const themeControl = Segmented({
        label: 'Theme',
        value: appStore.getState().preferences.theme,
        options: [
          { value: 'light', label: 'Light', icon: 'sun' },
          { value: 'dark', label: 'Dark', icon: 'moon' },
          { value: 'system', label: 'System', icon: 'phone' }
        ],
        onChange: (value) => updatePreference('theme', value)
      });
      const input = h('input', {
        class: 'input',
        id: 'welcome-name',
        type: 'text',
        maxlength: NAME_MAX_LENGTH,
        autocomplete: 'nickname',
        placeholder: 'Your name (optional)',
        value: name,
        'aria-describedby': 'welcome-name-error',
        onInput: (event) => {
          name = event.target.value;
          event.target.removeAttribute('aria-invalid');
          const err = root.querySelector('#welcome-name-error');
          if (err) err.textContent = '';
        }
      });
      content.append(
        h(
          'div',
          { class: 'onboarding__extra' },
          themeControl,
          h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'welcome-name' }, 'What should we call you?'), input, h('p', { class: 'field__error', id: 'welcome-name-error', role: 'alert' }))
        )
      );
    }

    const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, ...STEPS.map((_, i) => h('span', { class: `dot${i === step ? ' is-active' : ''}` })));
    const actions = h(
      'div',
      { class: 'onboarding__actions' },
      step > 0 && Button({ label: 'Back', variant: 'outlined', icon: 'arrowLeft', onClick: () => go(step - 1) }),
      isLast ? Button({ label: 'Get started', iconEnd: 'check', onClick: finish }) : Button({ label: 'Next', iconEnd: 'arrowRight', onClick: () => go(step + 1) })
    );
    const footer = h('div', { class: 'onboarding__footer' }, dots, h('p', { class: 'sr-only', role: 'status' }, `Step ${step + 1} of ${STEPS.length}`), actions);

    root.replaceChildren(top, art, content, footer);
  }

  render();
  return root;
}
