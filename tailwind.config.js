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
          950: '#040B16',
          900: '#081529',
          850: '#0C1E3A',
          800: '#10274A',
          700: '#173766',
          600: '#204B87',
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
        sans: ['IBM Plex Sans Arabic', 'Plus Jakarta Sans', 'Cairo', 'sans-serif'],
        latin: ['Plus Jakarta Sans', 'IBM Plex Sans Arabic', 'sans-serif'],
        cairo: ['Cairo', 'IBM Plex Sans Arabic', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'gold-glow': '0 10px 35px -5px rgba(212, 175, 55, 0.35)',
        'navy-deep': '0 24px 60px -12px rgba(4, 11, 22, 0.55)',
      },
    },
  },
  plugins: [],
};
