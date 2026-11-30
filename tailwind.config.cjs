/** Design tokens come from CSS variables so themes (dark / light / AMOLED) can switch at runtime. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
module.exports = {
  content: ['./index.html', './src/renderer/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), sidebar: v('sidebar'), surface: v('surface'), surface2: v('surface2'),
        hover: v('hover'), line: v('line'), accent: v('accent'), accent2: v('accent2'),
        text: v('text'), muted: v('muted'), ok: v('ok'), bad: v('bad'), warn: v('warn'), info: v('info'),
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { card: '10px', btn: '8px' },
    },
  },
  plugins: [],
};
