/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0b1117',
        panel: '#111923',
        line: '#263241',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(125, 211, 252, 0.1), 0 18px 50px rgba(0, 0, 0, 0.28)',
      },
    },
  },
  plugins: [],
};
