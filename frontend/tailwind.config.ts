import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aurora: {
          bg: {
            main: "var(--bg-main)",
            secondary: "var(--bg-secondary)",
            section: "var(--bg-section)",
            card: "var(--bg-card)",
            elevated: "var(--bg-elevated)",
            sidebar: "var(--bg-sidebar)",
            input: "var(--bg-input)",
          },
          accent: {
            electric: "var(--accent-electric)",
            royal: "var(--accent-royal)",
            neon: "var(--accent-neon)",
            violet: "var(--accent-violet)",
            purpleGlow: "var(--accent-purple-glow)",
            deepPurple: "var(--accent-deep-purple)",
            cyan: "var(--accent-cyan)",
            neonCyan: "var(--accent-neon-cyan)",
          },
          text: {
            primary: "var(--text-primary)",
            secondary: "var(--text-secondary)",
            muted: "var(--text-muted)",
            disabled: "var(--text-disabled)",
            link: "var(--text-link)",
          },
          status: {
            success: "var(--status-success)",
            warning: "var(--status-warning)",
            error: "var(--status-error)",
            info: "var(--status-info)",
          },
          border: {
            default: "var(--border-default)",
            active: "var(--border-active)",
            hover: "var(--border-hover)",
          },
        },
      },
      fontFamily: {
        heading: ["var(--font-manrope)", "Manrope", "sans-serif"],
        sans: [
          "var(--font-inter)",
          "Inter",
          "var(--font-noto-tamil)",
          "var(--font-noto-devanagari)",
          "sans-serif",
        ],
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "20px",
        "2xl": "24px",
      },
      spacing: {
        "1": "4px",
        "2": "8px",
        "3": "12px",
        "4": "16px",
        "6": "24px",
        "8": "32px",
        "12": "48px",
        "16": "64px",
        "24": "96px",
      },
      backgroundImage: {
        "aurora-primary": "linear-gradient(110deg, #4169FF, #7955FF)",
        "aurora-hero": "linear-gradient(135deg, #05091B, #111C4B, #21125A)",
        "aurora-glow": "linear-gradient(120deg, #4169FF, #7955FF, #35D5F2)",
        "aurora-card": "linear-gradient(145deg, #15264A, #101D3B)",
        "aurora-cyan": "linear-gradient(90deg, #258BFF, #35D5F2)",
      },
      boxShadow: {
        "aurora-sm": "0 4px 16px rgba(5, 9, 27, 0.45)",
        "aurora-md": "0 8px 32px rgba(5, 9, 27, 0.55), 0 0 24px rgba(65, 105, 255, 0.08)",
        "aurora-glow": "0 0 28px rgba(65, 105, 255, 0.25), 0 0 48px rgba(121, 85, 255, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
