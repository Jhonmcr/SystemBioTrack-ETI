// SUMMARY: Define los tokens visuales de code.html y limita Tailwind al Módulo 4.
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/features/justificativos/**/*.{js,jsx}"],
  darkMode: "class",
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        primary: "#881337",
        "primary-dark": "#640023",
        secondary: "#006591",
        "sidebar-dark": "#213145",
        "sidebar-active": "#004a6c",
        "sidebar-accent": "#4bbdff",
        "dark-bg": "#070A10",
        "dark-card": "#0E131F",
        "dark-border": "#1E293B",
        "dark-text": "#F8FAFC",
        "dark-muted": "#CBD5E1",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        display: ["Plus Jakarta Sans", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
};
