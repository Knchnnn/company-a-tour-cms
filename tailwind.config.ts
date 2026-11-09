import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: { ink: "#17231f", forest: "#245b48", "forest-dark": "#174433", sand: "#f4f1e9", mist: "#e8eee9", line: "#e4e7e1" },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: { soft: "0 12px 35px rgba(25,45,35,.08)" },
    },
  },
  plugins: [],
} satisfies Config;
