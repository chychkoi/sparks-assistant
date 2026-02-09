/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#e8f3ff',
          100: '#d0e8ff',
          200: '#a1d0ff',
          300: '#70b5fc',
          400: '#3d96f5',
          500: '#1a80e6',
          600: '#0a66c2',
          700: '#084e96',
          800: '#06396e',
          900: '#042649',
        },
      },
    },
  },
  plugins: [],
};
