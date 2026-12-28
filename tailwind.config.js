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
          950: '#122614',
          900: '#1B3B1E',
          800: '#2A582E',
          700: '#3D7340',
          600: '#558B4B',
          200: '#CFE0CA',
          100: '#E7F0E4',
          50: '#F4F8F2',
        },
        gold: {
          300: '#F3D98B',
          400: '#DFB654',
          500: '#C89B3C',
          600: '#A67C23',
          700: '#856117',
          100: '#FBF4E4',
        },
        car: {
          blue: '#003082',
          green: '#289728',
          yellow: '#FFCE00',
          red: '#D21034',
        },
        canvas: '#F3F6F0',
      },
      boxShadow: {
        native: '0 1px 2px rgba(18, 38, 20, 0.07), 0 0 0 1px rgba(27, 59, 30, 0.08)',
        panel: '0 4px 16px rgba(18, 38, 20, 0.09), 0 0 0 1px rgba(27, 59, 30, 0.07)',
        modal: '0 20px 50px rgba(14, 30, 16, 0.28), 0 0 0 1px rgba(27, 59, 30, 0.12)',
      },
    },
  },
  plugins: [],
};
