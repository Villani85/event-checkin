/** @type {import('tailwindcss').Config} */
// Brand palette (EventFlow visual direction).
module.exports = {
  content: ['./ui/**/*.{js,jsx}', './client/*.html'],
  theme: {
    extend: {
      colors: {
        canvas: '#F3F6FC',
        ink: '#14213C',
        muted: '#64748B',
        line: '#E2E8F2',
        brand: { DEFAULT: '#0758C9', dark: '#0348AC', soft: '#E1EDFF' },
        // ink: the brand green darkened for text on the soft green (4.36:1 -> 5.16:1, WCAG AA).
        ok: { DEFAULT: '#118044', soft: '#D7F7E3', ink: '#0E7340' },
        warn: { DEFAULT: '#A45B08', soft: '#FFF0D9' },
      },
    },
  },
  plugins: [],
};
