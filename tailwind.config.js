/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Los valores viven en index.css (tema Día por defecto, Noche con data-theme="night").
        ink: {
          900: "rgb(var(--ink-900) / <alpha-value>)",
          800: "rgb(var(--ink-800) / <alpha-value>)",
          700: "rgb(var(--ink-700) / <alpha-value>)",
          600: "rgb(var(--ink-600) / <alpha-value>)",
          500: "rgb(var(--ink-500) / <alpha-value>)",
        },
        coral: {
          DEFAULT: "rgb(var(--coral) / <alpha-value>)",
          soft: "rgb(var(--coral-soft) / <alpha-value>)",
          deep: "rgb(var(--coral-deep) / <alpha-value>)",
        },
        mint: {
          DEFAULT: "rgb(var(--mint) / <alpha-value>)",
          soft: "rgb(var(--mint-soft) / <alpha-value>)",
          deep: "rgb(var(--mint-deep) / <alpha-value>)",
        },
        gold: {
          DEFAULT: "rgb(var(--gold) / <alpha-value>)",
          soft: "rgb(var(--gold-soft) / <alpha-value>)",
        },
        sky: {
          DEFAULT: "rgb(var(--sky) / <alpha-value>)",
          soft: "rgb(var(--sky-soft) / <alpha-value>)",
        },
        // Errores y cariño (ver docs/DISENO-identidad-torre.md).
        rose: {
          DEFAULT: "rgb(var(--rose) / <alpha-value>)",
        },
        paper: {
          DEFAULT: "rgb(var(--paper) / <alpha-value>)",
          muted: "rgb(var(--paper-muted) / <alpha-value>)",
          faint: "rgb(var(--paper-faint) / <alpha-value>)",
        },
        // Texto oscuro fijo para ponerlo sobre el dorado en cualquier tema.
        ongold: "rgb(28 27 24 / <alpha-value>)",
      },
      fontFamily: {
        // Unbounded: títulos y números (ancha y geométrica, como ladrillos). Figtree: texto.
        display: ['"Unbounded"', "system-ui", "sans-serif"],
        sans: ['"Figtree"', "system-ui", "sans-serif"],
        // Ya no hay letra monoespaciada: las cifras usan Figtree con números tabulares.
        mono: ['"Figtree"', "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.7" },
          "70%": { transform: "scale(1.25)", opacity: "0" },
          "100%": { opacity: "0" },
        },
        // Micro-rebote para checks y logros
        "check-pop": {
          "0%":   { transform: "scale(0)", opacity: "0" },
          "60%":  { transform: "scale(1.25)" },
          "80%":  { transform: "scale(0.92)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        // Loader de marca: tres puntos que pulsean en onda
        "wave-dot": {
          "0%, 80%, 100%": { transform: "scaleY(0.4)", opacity: "0.4" },
          "40%": { transform: "scaleY(1)", opacity: "1" },
        },
        // Llamada en vivo: anillos que salen del orbe cuando habla el coach
        "live-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.8" },
          "100%": { transform: "scale(1.45)", opacity: "0" },
        },
        // Llamada en vivo: respiración suave cuando te toca hablar
        "live-breathe": {
          "0%, 100%": { transform: "scale(1)", opacity: "0.6" },
          "50%": { transform: "scale(1.08)", opacity: "1" },
        },
        // Llamada en vivo: ecualizador del coach
        "live-bar": {
          "0%, 100%": { height: "6px" },
          "50%": { height: "30px" },
        },
        // Avatar de Live: parpadeo y respiración
        "avatar-blink": {
          "0%, 93%, 100%": { transform: "scaleY(1)" },
          "96%": { transform: "scaleY(0.1)" },
        },
        "avatar-breathe": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-1.5px)" },
        },
        // Entrada suave para cards en lista
        "card-in": {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.985)" },
          "100%": { opacity: "1", transform: "none" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.85) translateY(12px)" },
          "100%": { opacity: "1", transform: "none" },
        },
      },
      transitionTimingFunction: {
        // Curvas de marca: salida rápida que frena suave, y un resorte corto.
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
      animation: {
        // "backwards" (no "both"): al terminar no queda ningún transform puesto.
        // Un transform residual convierte al contenedor en referencia de los
        // overlays `fixed` de adentro y los descoloca.
        "fade-up": "fade-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards",
        "pulse-ring": "pulse-ring 1.5s ease-out infinite",
        "check-pop": "check-pop 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
        "wave-dot": "wave-dot 1.2s ease-in-out infinite",
        "card-in": "card-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) backwards",
        "pop-in": "pop-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) backwards",
        "live-ring": "live-ring 1.8s ease-out infinite",
        "live-breathe": "live-breathe 2.4s ease-in-out infinite",
        "live-bar": "live-bar 0.9s ease-in-out infinite",
        "avatar-blink": "avatar-blink 4.6s ease-in-out infinite",
        "avatar-breathe": "avatar-breathe 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
