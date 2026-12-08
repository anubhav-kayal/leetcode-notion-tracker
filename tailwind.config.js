/** @type {import('tailwindcss').Config} */
const token = name => `rgb(var(--${name}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        paper: token('paper'),
        card: token('card'),
        well: token('well'),
        ink: token('ink'),
        graphite: token('graphite'),
        pencil: token('pencil'),
        rule: token('rule'),
        'rule-strong': token('rule-strong'),
        pen: token('pen'),
        'pen-soft': token('pen-soft'),
        highlight: token('highlight'),
        easy: token('easy'),
        medium: token('medium'),
        hard: token('hard'),
        ok: token('ok'),
        warn: token('warn'),
        bad: token('bad'),
      },
      borderRadius: {
        control: '6px',
        panel: '12px',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Modular scale (~1.2) anchored at 14px body text.
        caption: ['12px', { lineHeight: '16px' }],
        body: ['14px', { lineHeight: '20px' }],
        lead: ['16px', { lineHeight: '24px' }],
        title: ['20px', { lineHeight: '28px', letterSpacing: '-0.01em' }],
        display: ['28px', { lineHeight: '34px', letterSpacing: '-0.02em' }],
        hero: ['48px', { lineHeight: '52px', letterSpacing: '-0.03em' }],
      },
    },
  },
  plugins: [],
}
