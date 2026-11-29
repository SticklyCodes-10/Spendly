// Minimal observable store. Pure JS (no DOM), so it is trivially unit-testable.

export function createStore(initialState) {
  let state = { ...initialState };
  const listeners = new Set();

  return {
    getState() {
      return state;
    },
    /** Merge a partial state object, or a function (state) => partial. */
    setState(patch) {
      const partial = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...partial };
      listeners.forEach((fn) => {
        try {
          fn(state);
        } catch (error) {
          console.error('Store listener failed:', error?.message);
        }
      });
    },
    /** Returns an unsubscribe function. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}
