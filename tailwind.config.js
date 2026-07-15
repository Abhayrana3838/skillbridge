/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: "#6366f1",
          dark: "#4338ca",
        },
        void: "#04040a",
        surface: "#0a0a14",
        raised: "#10101e",
        neon: {
          violet: "#7c3aed",
          indigo: "#6366f1",
          cyan: "#06b6d4",
        },
        coral: "#f43f5e",
        acid: "#a3e635",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition: "200% center" },
        },
        "shimmer-sweep": {
          "0%": { transform: "translateX(-100%) skewX(-15deg)" },
          "100%": { transform: "translateX(250%) skewX(-15deg)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
        "glow-pulse": {
          "0%, 100%": { opacity: "0.4", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.08)" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        "gradient-shift": {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        "slide-up-blur": {
          from: { opacity: "0", transform: "translateY(24px)", filter: "blur(8px)" },
          to: { opacity: "1", transform: "translateY(0)", filter: "blur(0)" },
        },
        "slide-down-blur": {
          from: { opacity: "0", transform: "translateY(-24px)", filter: "blur(8px)" },
          to: { opacity: "1", transform: "translateY(0)", filter: "blur(0)" },
        },
        "breathe": {
          "0%, 100%": { opacity: "0.6", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.08)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.8" },
          "100%": { transform: "scale(1.7)", opacity: "0" },
        },
        "clip-reveal": {
          from: { clipPath: "inset(0 100% 0 0)" },
          to: { clipPath: "inset(0 0% 0 0)" },
        },
        "border-orbit": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "count-glow": {
          "0%": { textShadow: "0 0 0 rgba(99,102,241,0)" },
          "50%": { textShadow: "0 0 30px rgba(99,102,241,0.7)" },
          "100%": { textShadow: "0 0 0 rgba(99,102,241,0)" },
        },
        "bar-fill": {
          from: { width: "0%" },
          to: { width: "100%" },
        },
        "wave": {
          "0%,100%": { transform: "scaleY(1)" },
          "50%": { transform: "scaleY(1.6)" },
        },
      },
      animation: {
        shimmer: "shimmer 3s linear infinite",
        "shimmer-sweep": "shimmer-sweep 0.6s ease forwards",
        float: "float 7s ease-in-out infinite",
        "glow-pulse": "glow-pulse 3s ease-in-out infinite",
        "spin-slow": "spin-slow 20s linear infinite",
        "spin-reverse": "spin-slow 14s linear infinite reverse",
        marquee: "marquee 28s linear infinite",
        "marquee-slow": "marquee 50s linear infinite",
        "gradient-shift": "gradient-shift 6s ease infinite",
        "slide-up-blur": "slide-up-blur 0.6s cubic-bezier(0.16,1,0.3,1) both",
        "slide-down-blur": "slide-down-blur 0.6s cubic-bezier(0.16,1,0.3,1) both",
        breathe: "breathe 3s ease-in-out infinite",
        "pulse-ring": "pulse-ring 1.5s ease-out infinite",
        "clip-reveal": "clip-reveal 0.7s cubic-bezier(0.16,1,0.3,1) both",
        "border-orbit": "border-orbit 12s linear infinite",
        "count-glow": "count-glow 1.5s ease both",
        "bar-fill": "bar-fill 1s cubic-bezier(0.4,0,0.2,1) both",
        "wave": "wave 1s ease-in-out infinite",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.16, 1, 0.3, 1)",
        bounce: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
      backgroundSize: {
        "300%": "300% 300%",
      },
    },
  },
  plugins: [],
};
