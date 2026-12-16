/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Nunito"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      animation: {
        shake: 'shake 0.4s cubic-bezier(.36,.07,.19,.97) both',
        float: 'float 3s ease-in-out infinite',
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'zombie-walk': 'zombieWalk 0.65s ease-in-out infinite',
        'hero-breathe': 'heroBreathe 2.2s ease-in-out infinite',
        'parallax-slow': 'parallaxScroll 26s linear infinite',
        'parallax-mid': 'parallaxScroll 12s linear infinite',
        'parallax-fast': 'parallaxScroll 3.5s linear infinite',
        'sound-bar': 'soundBar 0.9s ease-in-out infinite',
      },
      keyframes: {
        shake: {
          '10%, 90%': { transform: 'translate3d(-3px, 0, 0)' },
          '20%, 80%': { transform: 'translate3d(5px, 0, 0)' },
          '30%, 50%, 70%': { transform: 'translate3d(-7px, 0, 0)' },
          '40%, 60%': { transform: 'translate3d(7px, 0, 0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-7px)' },
        },
        zombieWalk: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-3deg)' },
          '50%': { transform: 'translateY(-5px) rotate(4deg)' },
        },
        heroBreathe: {
          '0%, 100%': { transform: 'translateY(0px) scaleY(1)' },
          '50%': { transform: 'translateY(-4px) scaleY(1.03)' },
        },
        parallaxScroll: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        soundBar: {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
    },
  },
  plugins: [],
};
