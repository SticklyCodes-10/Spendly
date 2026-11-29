// Budgets SHELL — budget logic is a future milestone.
import { h } from '../utils/dom.js';
import { EmptyState, SkeletonList } from '../ui/components.js';

export function BudgetsScreen() {
  return h(
    'div',
    { class: 'screen' },
    EmptyState({
      icon: 'pie',
      tone: 'secondary',
      status: 'Planned',
      title: 'Budgets are on the way',
      body: 'Soon you’ll set spending limits and watch your progress here. Nothing to configure yet.'
    }),
    SkeletonList(2)
  );
}
