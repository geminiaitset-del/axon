/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-cairo)", "system-ui", "sans-serif"],
        display: ["var(--font-tajawal)", "var(--font-cairo)", "sans-serif"],
      },
      colors: {
        mix: {
          bg: "var(--bg)",
          panel: "var(--panel)",
          sidebar: "var(--sidebar)",
          surface: "var(--surface)",
          border: "var(--border)",
          accent: "var(--accent)",
          accent2: "var(--accent2)",
          accent3: "var(--accent3)",
          textPrimary: "var(--text-primary)",
          textSecondary: "var(--text-secondary)",
          good: "#34d399",
          warn: "#fbbf24",
          bad: "#f87171",
        },
      },
      backgroundImage: {
        "radial-glow":
          "radial-gradient(1200px circle at 20% 0%, rgba(236,72,153,0.2), transparent 60%), radial-gradient(900px circle at 80% 100%, rgba(168,85,247,0.15), transparent 60%)",
      },
      animation: {
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "glow": "glow 2.5s ease-in-out infinite",
        "float": "float 6s ease-in-out infinite",
      },
      keyframes: {
        glow: {
          "0%,100%": { boxShadow: "0 0 24px 0 rgba(236,72,153,0.25)" },
          "50%": { boxShadow: "0 0 48px 4px rgba(236,72,153,0.5)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
    },
  },
  plugins: [],
};
