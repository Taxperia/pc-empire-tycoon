/** Chart colours resolved from the active theme's CSS variables. */
const v = (name: string): string => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return raw ? `rgb(${raw.split(/\s+/).join(',')})` : '#888';
};

export function chartTheme() {
  return {
    accent: v('accent'),
    accent2: v('accent2'),
    ok: v('ok'),
    bad: v('bad'),
    warn: v('warn'),
    axis: v('muted'),
    grid: `rgba(${getComputedStyle(document.documentElement).getPropertyValue('--line').trim().split(/\s+/).join(',')},0.6)`,
    tooltip: { background: v('surface2'), border: `1px solid ${v('line')}`, borderRadius: 8, fontSize: 12, color: v('text') },
  };
}

export const SERIES_COLORS = ['#4F8CFF', '#7868E6', '#22C55E', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#84CC16'];
