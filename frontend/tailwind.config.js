/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { 50: '#eef2ff', 100: '#e0e7ff', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 900: '#1e1b4b' },
        plum: { 500: '#a855f7', 600: '#9333ea' },
      },
      boxShadow: { card: '0 2px 10px rgba(30, 27, 75, 0.06)', lift: '0 12px 28px rgba(30, 27, 75, 0.10)' },
    },
  },
  plugins: [],
};
