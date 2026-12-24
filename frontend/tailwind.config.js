/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: { sans: ['"DM Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        canvas: 'var(--canvas)',
        surface: 'var(--surface)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        soft: 'var(--soft)',
        bt: 'var(--bt)',
        brand: 'var(--pri)',
        accent: 'var(--acc)',
        navy: '#1D194C',
        ok: '#10B981',
        warn: '#F59E0B',
        bad: '#EF4444',
      },
      boxShadow: { card: 'var(--sh)' },
    },
  },
  plugins: [],
};
