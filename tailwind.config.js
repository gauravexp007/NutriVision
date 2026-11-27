/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F2',
        sand: '#F2EEE3',
        line: '#E6E1D4',
        ink: '#1E2421',
        muted: '#626C67',
        forest: '#14532D',
        moss: '#3D7A58',
        lime: '#BEEB7A',
        limeSoft: '#E8F6CF',
        clay: '#C4703F',
        gilt: '#A9854F',
        giltSoft: '#EADFC8',
        parchment: '#FBF7EE',
        noir: '#101713',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        luxe: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(30, 36, 33, 0.04), 0 8px 24px -16px rgba(30, 36, 33, 0.18)',
        lift: '0 2px 4px rgba(30, 36, 33, 0.05), 0 18px 40px -24px rgba(30, 36, 33, 0.3)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s ease-out both',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}
