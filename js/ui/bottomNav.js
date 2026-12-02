import { h } from '../utils/dom.js';
import { icon } from './icons.js';
import { navigate } from '../core/router.js';

/** Expressive navigation with a quick-add action that mirrors the sheet state. */
export function BottomNav({ routes }) {
  const links = routes.map((route) =>
    h('a', { class: 'nav-item', href: `#/${route.id}`, 'data-route': route.id },
      h('span', { class: 'nav-item__pill' }, icon(route.icon)),
      h('span', { class: 'nav-item__label' }, route.label))
  );
  const add = h('button', {
    type: 'button', class: 'nav-add', 'aria-label': 'Add income or expense',
    'aria-controls': 'quick-add-sheet', 'aria-expanded': 'false',
    onClick: () => {
      if (add.getAttribute('aria-expanded') === 'true') {
        document.querySelector('.transaction-sheet__close')?.click();
        return;
      }
      navigate('home');
      window.setTimeout(() => window.dispatchEvent(new Event('spendly:add-transaction')), 100);
    }
  }, h('span', { class: 'nav-add__shape', 'aria-hidden': 'true' }, '+'));

  const nav = h('nav', { class: 'bottom-nav', 'aria-label': 'Main' },
    ...links.slice(0, 2), add, ...links.slice(2));

  // The sheet is owned by the Home screen. Observe its real lifecycle so the
  // button never gets stuck in its expanded state after Escape/backdrop/close.
  const syncQuickAdd = () => {
    const opened = Boolean(document.querySelector('.transaction-scrim.is-open'));
    add.classList.toggle('is-open', opened);
    add.setAttribute('aria-expanded', String(opened));
    add.setAttribute('aria-label', opened ? 'Close quick add' : 'Add income or expense');
  };
  const observer = new MutationObserver(syncQuickAdd);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  nav.destroy = () => observer.disconnect();

  nav.setActive = (id) => links.forEach((link) => {
    if (link.dataset.route === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  return nav;
}
