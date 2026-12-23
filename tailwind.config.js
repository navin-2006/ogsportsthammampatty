/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: '#2D493B',
        cream: '#F3EADB',
        coral: '#FF7F50',
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slowZoom: {
          '0%': { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.75s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-up-delay-1': 'fadeUp 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.12s forwards',
        'fade-up-delay-2': 'fadeUp 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.24s forwards',
        'fade-up-delay-3': 'fadeUp 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.36s forwards',
        'fade-in': 'fadeIn 0.8s ease-out forwards',
        'slow-zoom': 'slowZoom 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
}
