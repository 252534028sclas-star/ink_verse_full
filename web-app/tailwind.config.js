/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          bg: '#0E1116',
          surface: '#161B22',
          elevated: '#1E242E',
          border: '#2B3340',
          accent: '#00C8D7',
          'accent-hover': '#00B2C0',
          text: '#F3F6FA',
          muted: '#9AA4B2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
    },
  },
  plugins: [],
};
