// Insights SHELL — charts and analytics are a future milestone.
import { h } from '../utils/dom.js';
import { EmptyState, SkeletonList } from '../ui/components.js';

export function InsightsScreen() {
  return h(
    'div',
    { class: 'screen' },
    EmptyState({
      icon: 'bars',
      tone: 'tertiary',
      status: 'Planned',
      title: 'Insights need data first',
      body: 'Once you can record transactions, charts and trends will appear here.'
    }),
    SkeletonList(2)
  );
}
