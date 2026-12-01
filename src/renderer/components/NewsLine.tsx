import { techById, type GameState, type NewsItem } from '@engine/index';
import { useT } from '@/i18n';
import { compact, gameDate, money } from '@/lib/format';
import { cx } from './ui';

export function useTechName(): (id: string) => string {
  const t = useT();
  return (id: string) => {
    const def = techById(id);
    return def ? t(def.name.key, def.name.params) : id;
  };
}

/** One news entry rendered from its translation key and parameters. */
export function NewsLine({ item, state, withDate }: { item: NewsItem; state: GameState; withDate?: boolean }) {
  const t = useT();
  const techName = useTechName();
  const params: Record<string, string | number> = { ...item.params };
  if (typeof params.tech === 'string') params.tech = techName(params.tech);
  // Parameters that are themselves translation keys (factory types, commodities).
  for (const k of ['type', 'material', 'client'] as const) if (typeof params[k] === 'string') params[k] = t(params[k] as string);
  if (typeof params.country === 'string') params.country = t(`country.${params.country}`);
  for (const k of ['amount', 'profit', 'expected', 'fine', 'value'] as const) if (typeof params[k] === 'number') params[k] = money(params[k] as number);
  for (const k of ['units', 'shares'] as const) if (typeof params[k] === 'number') params[k] = compact(params[k] as number);
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span
        className={cx(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          item.severity === 'good' && 'bg-ok',
          item.severity === 'bad' && 'bg-bad',
          item.severity === 'warn' && 'bg-warn',
          item.severity === 'info' && 'bg-info',
        )}
      />
      {withDate && <span className="num shrink-0 text-muted">{gameDate(state.settings.startYear, item.day)}</span>}
      <span className="truncate">{t(item.key, params)}</span>
    </span>
  );
}
