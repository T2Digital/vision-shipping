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
          950: '#071F4A',
          900: '#0B2D69',
          850: '#103A84',
          800: '#1649A0',
          700: '#1E5BC0',
          600: '#2B6FE0',
        },
        gold: {
          600: '#B5891C',
          500: '#D4AF37',
          400: '#E5C158',
          300: '#F3D98B',
          200: '#FBF0C4',
          100: '#FEF9E7',
          50: '#FFFDF5',
        },
        maritime: {
          blue: '#0E294B',
          accent: '#E5C158',
          light: '#F4F7FB',
          border: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['Cairo', 'Plus Jakarta Sans', 'sans-serif'],
        latin: ['Plus Jakarta Sans', 'Cairo', 'sans-serif'],
        cairo: ['Cairo', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'gold-glow': '0 10px 35px -5px rgba(229, 193, 88, 0.45)',
        'navy-deep': '0 22px 55px -10px rgba(7, 36, 88, 0.58), 0 0 26px rgba(56, 189, 248, 0.16)',
        'sapphire-glow': '0 0 32px rgba(56, 189, 248, 0.32), inset 0 1px 1px rgba(255, 255, 255, 0.35)',
      },
    },
  },
  plugins: [],
};
