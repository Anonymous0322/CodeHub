/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#141210',
          secondary: '#1e1a16',
          card: '#1e1a16',
          glass: 'rgba(30, 26, 22, 0.85)',
        },
        warm: {
          amber: '#f59e0b',
          orange: '#f97316',
          emerald: '#10b981',
          coral: '#fb7185',
          cream: '#fffbf2',
          sand: '#c4b5a5',
          bark: '#28221d',
          line: '#3a3129',
        },
        // Keep legacy token names mapped harmoniously to the warm palette so every untouched component automatically upgrades!
        neon: {
          blue: '#f59e0b',
          cyan: '#fbbf24',
          purple: '#f97316',
          pink: '#fb7185',
          green: '#10b981',
          yellow: '#fcd34d',
        },
        text: {
          primary: '#fffbf5',
          secondary: '#c4b5a5',
          muted: '#8e7f71',
        },
      },
      fontFamily: {
        sans: ['Nunito', 'DM Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Fredoka', 'Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        sm: '10px',
        md: '14px',
        lg: '18px',
        xl: '24px',
        '2xl': '28px',
        full: '9999px',
      },
    },
  },
  plugins: [],
};
