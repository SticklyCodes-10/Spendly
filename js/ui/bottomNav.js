import { h } from '../utils/dom.js';
import { icon } from './icons.js';
import { navigate } from '../core/router.js';

/** Expressive four-destination bar with a prominent central quick-add action. */
export function BottomNav({ routes }) {
  const groups = [routes.slice(0, 2), routes.slice(2, 4)];
  const links = routes.map((route) =>
    h('a', { class: 'nav-item', href: `#/${route.id}`, 'data-route': route.id },
      h('span', { class: 'nav-item__pill' }, icon(route.icon)),
      h('span', { class: 'nav-item__label' }, route.label))
  );
  const add = h('button', { type:'button', class:'nav-add', 'aria-label':'Add income or expense',
    onClick: () => {
      navigate('home');
      window.setTimeout(() => window.dispatchEvent(new Event('spendly:add-transaction')), 100);
    }
  }, h('span', { class:'nav-add__shape' }, '+'));
  const nav = h('nav', { class: 'bottom-nav', 'aria-label': 'Main' },
    ...links.slice(0,2), add, ...links.slice(2));
  nav.setActive = (id) => links.forEach((link) => {
    if (link.dataset.route === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  return nav;
}
