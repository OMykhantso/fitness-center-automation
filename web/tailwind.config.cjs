module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Синхронізовано з мобільним додатком
        'primary': '#00ff87',
        'dark': '#0a0a0a',
        'dark-bg': '#0d0d0d',
      },
      backgroundColor: {
        'app-dark': '#0a0a0a',
        'app-darker': '#0d0d0d',
      }
    },
  },
  plugins: [],
}
