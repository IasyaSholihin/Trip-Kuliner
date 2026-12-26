import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0D0D0D',
        ink: '#121212',
        surface: '#1C1C1E',
        raised: '#27272B',
        line: '#2E2E32',
        primary: { DEFAULT: '#E05A47', dark: '#C94C3A' },
        terra: '#B8613F',
        cocoa: '#3A2A22',
        cream: '#F3E9E0',
        muted: '#9C938C',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        sheet: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: { sheet: 'sheet .22s ease-out' },
    },
  },
  plugins: [],
}

export default config
