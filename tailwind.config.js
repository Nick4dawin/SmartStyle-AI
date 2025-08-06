/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#111111',
        secondary: '#666666',
        background: '#FAFAFA',
        accent: '#D5BDAF',
        border: '#E0E0E0',
        danger: '#E63946',
        success: '#2A9D8F'
      },
      fontFamily: {
        'heading': ['Playfair Display', 'serif'],
        'body': ['Inter', 'sans-serif']
      },
      aspectRatio: {
        'clothing': '4/5'
      },
      borderRadius: {
        'sm': '4px',
        'md': '8px',
        'lg': '16px'
      },
      boxShadow: {
        'subtle': '0 1px 3px rgba(0, 0, 0, 0.05)',
        'card': '0 4px 6px rgba(0, 0, 0, 0.1)',
        'elevated': '0 8px 25px rgba(0, 0, 0, 0.15)'
      }
    },
  },
  plugins: [],
}