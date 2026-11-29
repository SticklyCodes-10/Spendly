// Home dashboard SHELL. No financial figures yet — placeholders are clearly labelled.
import { h } from '../utils/dom.js';
import { appStore } from '../core/appState.js';
import { navigate } from '../core/router.js';
import { greetingFor } from '../utils/format.js';
import { Card, CardHeader, Chip, Button } from '../ui/components.js';
import { icon } from '../ui/icons.js';

const STORAGE_TEXT = {
  initializing: 'Starting…',
  ready: 'Saved on this device',
  error: 'Storage unavailable'
};

export function HomeScreen() {
  const { displayName } = appStore.getState().preferences;
  const hello = displayName ? `${greetingFor()}, ${displayName}` : greetingFor();

  const storageValue = h('span', { class: 'list-row__value' });
  const onlineValue = h('span', { class: 'list-row__value' });
  const paint = (state) => {
    storageValue.textContent = STORAGE_TEXT[state.storageStatus] || '';
    onlineValue.textContent = state.online ? 'Online (not required)' : 'Offline — all good';
  };
  paint(appStore.getState());

  const el = h(
    'div',
    { class: 'screen' },
    h('div', { class: 'greeting' }, h('p', { class: 'greeting__hello t-small' }, hello), h('h2', { class: 't-headline' }, 'Here’s your money at a glance')),

    Card(
      { tone: 'primary', className: 'hero', label: 'Balance overview' },
      h('p', { class: 't-label' }, 'Total balance'),
      h('p', { class: 'hero__amount', 'aria-label': 'No balance yet' }, '—'),
      Chip({ label: 'Coming soon', icon: 'sparkle', tone: 'onCard' })
    ),

    h(
      'div',
      { class: 'grid-2' },
      Card({ tone: 'secondary' }, h('p', { class: 'stat__label' }, icon('trendUp', { size: 'sm' }), 'Income'), h('p', { class: 'stat__value' }, '—')),
      Card({ tone: 'tertiary' }, h('p', { class: 'stat__label' }, icon('trendDown', { size: 'sm' }), 'Spending'), h('p', { class: 'stat__value' }, '—'))
    ),

    Card(
      { variant: 'elevated' },
      CardHeader({ title: 'Foundation status', icon: 'check', tone: 'secondary' }),
      h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'Your data'), storageValue),
      h('div', { class: 'list-row' }, h('span', { class: 'list-row__label' }, 'Connection'), onlineValue),
      h('p', { class: 't-small t-muted', style: null }, 'Transactions, budgets and insights will arrive in upcoming updates.')
    ),

    Card(
      { variant: 'outlined' },
      CardHeader({ title: 'Make it yours', icon: 'settings', tone: 'tertiary' }),
      h('p', { class: 't-muted' }, 'Switch between light and dark, or add your name.'),
      h('div', { class: 'button-stack' }, Button({ label: 'Open settings', variant: 'tonal', iconEnd: 'arrowRight', onClick: () => navigate('settings') }))
    )
  );

  const unsubscribe = appStore.subscribe(paint);
  el.destroy = unsubscribe;
  return el;
}
