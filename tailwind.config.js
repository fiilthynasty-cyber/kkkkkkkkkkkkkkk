/** @type {import('tailwindcss').Config} */
const config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#f8f5ee",
        foreground: "#1f1b16",
        card: "#fffdf8",
        border: "#e9dfcc",
        accent: "#b78c3a",
        muted: "#f0e8da",
      },
      boxShadow: {
        soft: "0 10px 30px rgba(73, 56, 28, 0.08)",
      },
      borderRadius: {
        xl: "1rem",
      },
    },
  },
  plugins: [],
};

export default config;

