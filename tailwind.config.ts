import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0f1117",
        surface: "#1a1d27",
        "surface-2": "#232736",
        border: "#2a2f3f",
        accent: "#6c63ff",
        "accent-hover": "#7d75ff",
        success: "#43e97b",
        muted: "#8b93a7",
      },
    },
  },
  plugins: [],
};

export default config;
