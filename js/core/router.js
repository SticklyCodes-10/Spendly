// Tiny hash router: "#/home", "#/settings", ... Works on file-less WebViews (Capacitor) without server config.

function currentId() {
  return location.hash.replace(/^#\/?/, '').split('?')[0];
}

/**
 * @param {{routes: string[], fallback: string, guard?: (id: string) => (string|null), onRoute: (id: string) => void}} options
 */
export function startRouter({ routes, fallback, guard, onRoute }) {
  const resolve = () => {
    let id = currentId();
    if (!routes.includes(id)) id = fallback;
    const redirect = guard ? guard(id) : null;
    if (redirect && redirect !== id) id = redirect;

    const wanted = `#/${id}`;
    if (location.hash !== wanted) {
      try {
        history.replaceState(null, '', wanted);
      } catch {
        location.hash = wanted;
        return; // hashchange will call resolve again
      }
    }
    onRoute(id);
  };

  window.addEventListener('hashchange', resolve);
  resolve();
  return { resolve };
}

export function navigate(id) {
  const wanted = `#/${id}`;
  if (location.hash !== wanted) location.hash = wanted;
}
