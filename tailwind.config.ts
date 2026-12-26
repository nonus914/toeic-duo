import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brand: {
          green: '#58CC02',
          'green-dark': '#46A302',
          orange: '#FF9600',
          'orange-dark': '#E07B00',
          blue: '#1CB0F6',
          'blue-dark': '#1899D6',
          red: '#FF4B4B',
          'red-dark': '#EA2B2B',
          purple: '#CE82FF',
          'purple-dark': '#A560E8',
          gold: '#FFC800',
          'gold-dark': '#E5A800',
        },
        surface: {
          dark: '#131F24',
          'dark-card': '#1B2B33',
          'dark-border': '#2B3E47',
        },
      },
      boxShadow: {
        chunky: '0 4px 0 0 rgba(0, 0, 0, 0.15)',
      },
    },
  },
  plugins: [],
};

export default config;
