/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit", "Vazirmatn", "sans-serif"],
        serif: ["Literata", "Georgia", "serif"],
      },
      colors: {
        ink: "#10233f",
        blue: "#155eef",
      },
    },
  },
  plugins: [],
};
