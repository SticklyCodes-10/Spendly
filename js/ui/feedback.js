// Toasts and confirm dialog.
import { h } from '../utils/dom.js';
import { Button } from './components.js';

export function showToast(message, { tone = 'default', duration = 3200 } = {}) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const toast = h('div', { class: `toast${tone === 'error' ? ' toast--error' : ''}` }, message);
  region.append(toast);
  while (region.children.length > 3) region.firstElementChild.remove();

  setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

/** @returns {Promise<boolean>} true if confirmed */
export function confirmDialog({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { class: 'dialog', 'aria-labelledby': 'dialog-title', 'aria-describedby': 'dialog-body' });
    let answer = false;

    const close = (value) => {
      answer = value;
      dialog.close();
    };

    dialog.append(
      h('h2', { class: 't-title', id: 'dialog-title' }, title),
      h('p', { class: 'dialog__body', id: 'dialog-body' }, body),
      h(
        'div',
        { class: 'dialog__actions' },
        Button({ label: cancelLabel, variant: 'text', onClick: () => close(false) }),
        Button({ label: confirmLabel, variant: danger ? 'danger' : 'filled', onClick: () => close(true) })
      )
    );
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(answer);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
