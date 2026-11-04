/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071526',
          900: '#0a1d37',
          800: '#0e2a4f',
          700: '#143867',
          600: '#1c4c87',
        },
        gold: {
          600: '#b8860b',
          500: '#d4af37',
          400: '#e5be49',
          300: '#f1d279',
          100: '#fef9e7',
        },
        maritime: {
          blue: '#0E294B',
          accent: '#E69E26',
          light: '#F0F4F8',
          border: '#E2E8F0',
        }
      },
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
