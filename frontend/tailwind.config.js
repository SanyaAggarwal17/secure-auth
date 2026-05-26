/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        vault: {
          950: '#10233d',
          900: '#17314f',
          800: '#234566',
        },
        sand: {
          50: '#f8faf8',
          100: '#eef4f1',
          200: '#dbe7e1',
        },
      },
      boxShadow: {
        vault: '0 32px 90px rgba(16, 35, 61, 0.18)',
      },
    },
  },
  plugins: [],
};
