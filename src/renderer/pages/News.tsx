/** TechNews feed (spec §47, first slice: economy, rivals, products, research, finance). */
import { useState } from 'react';
import type { GameState, NewsItem } from '@engine/index';
import { Card, Segmented } from '@/components/ui';
import { NewsLine } from '@/components/NewsLine';
import { useT } from '@/i18n';

type Filter = 'all' | 'mine' | NewsItem['kind'];

export function News({ state }: { state: GameState }) {
  const t = useT();
  const [filter, setFilter] = useState<Filter>('all');
  const items = state.news.filter((n) => filter === 'all' || (filter === 'mine' ? n.player : n.kind === filter));
  const filters: Filter[] = ['all', 'mine', 'product', 'competitor', 'research', 'economy', 'finance', 'world'];
  return (
    <div className="animate-in space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">TechNews</h2>
        <div className="w-[720px]">
          <Segmented<Filter> value={filter} onChange={setFilter} options={filters.map((f) => ({ value: f, label: t(`newsFilter.${f}`) }))} />
        </div>
      </div>
      <Card pad={false}>
        <div className="divide-y divide-line/60">
          {items.length === 0 && <div className="p-4 text-sm text-muted">{t('event.none')}</div>}
          {items.slice(0, 150).map((n) => (
            <div key={n.id} className="px-4 py-2.5 text-sm">
              <NewsLine item={n} state={state} withDate />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
