// Reusable UI components. Each returns a DOM element.
import { h } from '../utils/dom.js';
import { icon } from './icons.js';

/** variant: filled | tonal | outlined | text | danger */
export function Button({ label, variant = 'filled', icon: iconName, iconEnd, onClick, type = 'button', block = false, disabled = false, ariaLabel, className = '' }) {
  return h(
    'button',
    {
      type,
      class: `btn btn--${variant}${block ? ' btn--block' : ''}${className ? ` ${className}` : ''}`,
      disabled,
      'aria-label': ariaLabel,
      onClick
    },
    iconName && icon(iconName),
    h('span', { class: 'btn__label' }, label),
    iconEnd && icon(iconEnd)
  );
}

export function IconButton({ icon: iconName, label, onClick }) {
  return h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onClick }, icon(iconName));
}

/** variant: filled | elevated | outlined — tone: primary | secondary | tertiary (optional) */
export function Card({ variant = 'filled', tone, className = '', as = 'section', label } = {}, ...children) {
  const classes = ['card', variant !== 'filled' && `card--${variant}`, tone && `card--${tone}`, className].filter(Boolean).join(' ');
  return h(as, { class: classes, 'aria-label': label }, ...children);
}

export function CardHeader({ title, icon: iconName, tone = 'primary', headingId }) {
  return h(
    'div',
    { class: 'card__head' },
    iconName && h('span', { class: `blob blob--sm blob--${tone}`, 'aria-hidden': 'true' }, icon(iconName)),
    h('h2', { class: 'card__title', id: headingId }, title)
  );
}

/** tone: primary | secondary | tertiary | error | onCard */
export function Chip({ label, icon: iconName, tone }) {
  const toneClass = tone === 'onCard' ? 'chip--on-card' : tone ? `chip--${tone}` : '';
  return h('span', { class: `chip ${toneClass}`.trim() }, iconName && icon(iconName, { size: 'sm' }), label);
}

export function EmptyState({ icon: iconName, title, body, status, tone = 'primary' }) {
  return h(
    'div',
    { class: 'empty-state' },
    h('div', { class: `blob blob--${tone}`, 'aria-hidden': 'true' }, icon(iconName, { size: 'xl' })),
    status && Chip({ label: status, tone }),
    h('h2', { class: 't-title' }, title),
    h('p', { class: 'empty-state__body' }, body)
  );
}

/** Decorative placeholder rows showing where content will appear. Hidden from assistive tech. */
export function SkeletonList(count = 3) {
  const rows = Array.from({ length: count }, () =>
    h('div', { class: 'skeleton-row' }, h('div', { class: 'skeleton-dot' }), h('div', { class: 'skeleton-lines' }, h('div', { class: 'skeleton-line' }), h('div', { class: 'skeleton-line' })), h('div', { class: 'skeleton-pill' }))
  );
  return h('div', { class: 'skeleton-list', 'aria-hidden': 'true' }, ...rows);
}

/** Accessible radio-group style segmented control with arrow-key support. */
export function Segmented({ label, options, value, onChange }) {
  let current = value;
  const el = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label });

  const buttons = options.map((option) => {
    const button = h(
      'button',
      { type: 'button', role: 'radio', class: 'segmented__item', onClick: () => select(option.value, true) },
      option.icon && icon(option.icon, { size: 'sm' }),
      h('span', {}, option.label)
    );
    button.dataset.value = option.value;
    return button;
  });

  function paint() {
    buttons.forEach((button) => {
      const selected = button.dataset.value === current;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
  }

  function select(next, notify) {
    current = next;
    paint();
    if (notify && onChange) onChange(next);
  }

  el.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = buttons.findIndex((b) => b.dataset.value === current);
    const next = buttons[(index + step + buttons.length) % buttons.length];
    select(next.dataset.value, true);
    next.focus();
  });

  el.append(...buttons);
  paint();
  el.setValue = (next) => select(next, false);
  return el;
}
