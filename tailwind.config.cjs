/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./newtab.html", "./options.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // macOS-ish neutrals + Apple blue accent (approximation for web UI).
        accent: "rgb(0 122 255 / <alpha-value>)",
        surface: "rgb(255 255 255 / <alpha-value>)",
        surfaceDark: "rgb(2 6 23 / <alpha-value>)",
        surfaceMuted: "rgb(248 250 252 / <alpha-value>)",
        borderSubtle: "rgb(15 23 42 / <alpha-value>)",
        borderSubtleDark: "rgb(255 255 255 / <alpha-value>)",
        textPrimary: "rgb(15 23 42 / <alpha-value>)",
        textMuted: "rgb(100 116 139 / <alpha-value>)",
        textPrimaryDark: "rgb(226 232 240 / <alpha-value>)",
        textMutedDark: "rgb(148 163 184 / <alpha-value>)"
      },
      backgroundImage: {
        loginGlow:
          "radial-gradient(900px 560px at 20% 20%, rgba(255,255,255,0.65) 0%, rgba(245,246,250,0.95) 60%, rgba(236,242,255,1) 100%)",
        loginGlowDark:
          "radial-gradient(1100px 680px at 18% 22%, rgba(30,41,59,1) 0%, rgba(11,18,32,1) 55%, rgba(2,6,23,1) 100%)",
        wallpaperOverlay:
          "linear-gradient(to bottom, rgba(0, 0, 0, 0.30), rgba(0, 0, 0, 0.08) 55%, rgba(0, 0, 0, 0.28)), radial-gradient(900px 560px at 20% 20%, rgba(255, 255, 255, 0.06), transparent 55%)"
      },
      borderRadius: {
        xl: "16px",
        "2xl": "20px",
        "3xl": "24px"
      },
      boxShadow: {
        glass: "0 30px 80px rgba(0,0,0,0.18)",
        glassDark: "0 35px 90px rgba(0,0,0,0.55)",
        tile: "0 1px 2px rgba(0,0,0,0.08)"
      },
      keyframes: {
        kenburns: {
          from: {
            transform:
              "translate3d(var(--kb-from-x, 0%), var(--kb-from-y, 0%), 0) scale(var(--kb-from-scale, 1))"
          },
          to: {
            transform:
              "translate3d(var(--kb-to-x, -2%), var(--kb-to-y, -2%), 0) scale(var(--kb-to-scale, 1.12))"
          }
        }
      },
      animation: {
        kenburns: "kenburns var(--kb-duration, 45000ms) ease-in-out infinite alternate"
      }
    }
  },
  plugins: []
};
