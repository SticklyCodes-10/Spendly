// Transactions SHELL — transaction management is a future milestone.
import { h } from '../utils/dom.js';
import { EmptyState, SkeletonList } from '../ui/components.js';

export function TransactionsScreen() {
  return h(
    'div',
    { class: 'screen' },
    EmptyState({
      icon: 'receipt',
      tone: 'primary',
      status: 'Planned',
      title: 'No transactions yet',
      body: 'Your income and spending will be listed here. Adding transactions isn’t available in this version.'
    }),
    SkeletonList(3)
  );
}
