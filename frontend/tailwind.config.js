/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class', // enable class-based dark mode
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#0d0f14',
          800: '#141720',
          700: '#1c2030',
          600: '#252a3a',
          500: '#2e3448',
        },
        gold: {
          400: '#f5c842',
          500: '#e8b800',
          600: '#c99d00',
        },
        muted: '#6b7280',
      },
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        body:    ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}