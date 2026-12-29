/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Every page uses these names, so the look of the site is changed here
      colors: {
        brand: {
          50: "#eef6f5",
          100: "#d7eae7",
          200: "#aed5cf",
          300: "#7db9b1",
          600: "#0f6e65",
          700: "#0b5750",
          800: "#0c4540",
          900: "#0b3532",
        },
        ink: "#10201e", // headings and main text
        muted: "#566663", // secondary text, readable on white and canvas
        line: "#e2e8e6",
        canvas: "#f6f8f7",
      },
      fontFamily: { sans: ['"Instrument Sans"', "system-ui", "sans-serif"] },
      boxShadow: {
        card: "0 1px 2px rgb(16 32 30 / 0.05), 0 4px 16px rgb(16 32 30 / 0.05)",
        pop: "0 2px 6px rgb(16 32 30 / 0.06), 0 18px 48px rgb(16 32 30 / 0.16)",
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: "translateY(8px)" }, to: { opacity: 1, transform: "none" } },
      },
      animation: { rise: "rise 250ms ease-out both" },
    },
  },
  plugins: [],
};
