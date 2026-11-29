import { h } from '../utils/dom.js';

/** Reusable page header. `actions` is an array of elements (e.g. IconButton). */
export function Header({ title, subtitle, actions = [] }) {
  return h(
    'header',
    { class: 'app-header' },
    h('div', { class: 'app-header__text' }, h('h1', { class: 'app-header__title' }, title), subtitle && h('p', { class: 'app-header__subtitle' }, subtitle)),
    actions.length > 0 && h('div', { class: 'app-header__actions' }, ...actions)
  );
}
