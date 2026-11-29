import { h } from '../utils/dom.js';
import { icon } from './icons.js';

/** Persistent bottom navigation. Call el.setActive(routeId | null) on route change. */
export function BottomNav({ routes }) {
  const links = routes.map((route) =>
    h('a', { class: 'nav-item', href: `#/${route.id}`, 'data-route': route.id }, h('span', { class: 'nav-item__pill' }, icon(route.icon)), h('span', { class: 'nav-item__label' }, route.label))
  );
  const nav = h('nav', { class: 'bottom-nav', 'aria-label': 'Main' }, ...links);

  nav.setActive = (id) => {
    links.forEach((link) => {
      if (link.dataset.route === id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  };
  return nav;
}
