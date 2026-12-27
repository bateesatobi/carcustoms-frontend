/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Roboto"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        condensed: ['"Roboto Condensed"', '"Roboto"', 'sans-serif'],
        mono: ['"Roboto Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        sovereign: {
          950: '#071930',
          900: '#0B2545',
          800: '#134074',
          700: '#1B5299',
          600: '#2567B8',
          100: '#E8F0FA',
          50: '#F4F7FB',
        },
        gold: {
          500: '#C89B3C',
          600: '#A67C23',
          100: '#FBF4E4',
        },
        car: {
          blue: '#003082',
          green: '#289728',
          yellow: '#FFCE00',
          red: '#D21034',
        },
        canvas: '#F2F5F8',
      },
      boxShadow: {
        native: '0 1px 2px rgba(11, 37, 69, 0.06), 0 0 0 1px rgba(11, 37, 69, 0.07)',
        panel: '0 4px 16px rgba(11, 37, 69, 0.08), 0 0 0 1px rgba(11, 37, 69, 0.06)',
        modal: '0 20px 50px rgba(7, 25, 48, 0.24), 0 0 0 1px rgba(11, 37, 69, 0.1)',
      },
    },
  },
  plugins: [],
};
