/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./newtab.html", "./options.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      borderRadius: {
        xl: "16px",
        "2xl": "20px",
        "3xl": "24px"
      },
      boxShadow: {
        glass: "0 30px 80px rgba(0,0,0,0.18)",
        glassDark: "0 35px 90px rgba(0,0,0,0.55)"
      }
    }
  },
  plugins: []
};

