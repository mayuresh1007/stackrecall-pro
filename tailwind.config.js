/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    screens: {
      xs: '375px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        // Core surface & text semantic tokens (synced with design/tokens.json)
        root: 'var(--bg-root)',
        background: 'var(--bg-root)',
        foreground: 'var(--text-primary)',
        elevated: 'var(--bg-elevated)',
        surface: 'var(--bg-surface)',
        hover: 'var(--bg-hover)',
        subtle: 'var(--border-subtle)',
        focus: 'var(--border-focus)',
        border: 'var(--border-subtle)',
        input: 'var(--border-subtle)',
        ring: 'rgb(var(--brand-rgb) / <alpha-value>)',

        card: {
          DEFAULT: 'var(--bg-elevated)',
          foreground: 'var(--text-primary)',
        },
        popover: {
          DEFAULT: 'var(--bg-elevated)',
          foreground: 'var(--text-primary)',
        },
        primary: {
          DEFAULT: 'rgb(var(--brand-rgb) / <alpha-value>)',
          hover: 'rgb(var(--brand-hover-rgb) / <alpha-value>)',
          foreground: '#FFFFFF',
          dim: 'var(--brand-dim)',
          text: 'var(--brand-text)',
        },
        secondary: {
          DEFAULT: 'var(--bg-surface)',
          foreground: 'var(--text-secondary)',
        },
        muted: {
          DEFAULT: 'var(--bg-surface)',
          foreground: 'var(--text-muted)',
        },
        accent: {
          DEFAULT: 'var(--bg-hover)',
          foreground: 'var(--text-primary)',
        },
        destructive: {
          DEFAULT: 'rgb(var(--danger-rgb) / <alpha-value>)',
          foreground: '#FFFFFF',
          dim: 'var(--danger-dim)',
          text: 'var(--danger-text)',
        },

        // Semantic status tokens (WCAG AA compliant in both light & dark themes)
        brand: {
          DEFAULT: 'rgb(var(--brand-rgb) / <alpha-value>)',
          hover: 'rgb(var(--brand-hover-rgb) / <alpha-value>)',
          dim: 'var(--brand-dim)',
          text: 'var(--brand-text)',
        },
        success: {
          DEFAULT: 'rgb(var(--emerald-rgb) / <alpha-value>)',
          dim: 'var(--emerald-dim)',
          text: 'var(--emerald-text)',
        },
        warning: {
          DEFAULT: 'rgb(var(--amber-rgb) / <alpha-value>)',
          dim: 'var(--amber-dim)',
          text: 'var(--amber-text)',
        },
        neural: {
          DEFAULT: 'rgb(var(--violet-rgb) / <alpha-value>)',
          dim: 'var(--violet-dim)',
          text: 'var(--violet-text)',
        },
        emerald: {
          DEFAULT: 'rgb(var(--emerald-rgb) / <alpha-value>)',
          dim: 'var(--emerald-dim)',
          text: 'var(--emerald-text)',
        },
        amber: {
          DEFAULT: 'rgb(var(--amber-rgb) / <alpha-value>)',
          dim: 'var(--amber-dim)',
          text: 'var(--amber-text)',
        },
        gold: 'var(--gold)',

        // Text hierarchy aliases
        'text-sec': 'var(--text-secondary)',
        'text-sub': 'var(--text-secondary)',
        'text-ter': 'var(--text-tertiary)',
        'text-mut': 'var(--text-muted)',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        sheet: 'var(--radius-sheet)',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'Roboto', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: 'var(--card-shadow)',
        elevated: 'var(--elevated-shadow)',
        modal: 'var(--modal-shadow)',
      },
      minHeight: {
        touch: '44px',
        'touch-lg': '48px',
      },
      minWidth: {
        touch: '44px',
        'touch-lg': '48px',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.65' },
          '50%': { transform: 'scale(1.12)', opacity: '1' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'sheet-up': {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        breathe: 'breathe 4s ease-in-out infinite',
        'fade-in': 'fade-in 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        'sheet-up': 'sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
