const colors = require('tailwindcss/colors')

module.exports = {
  content: [
    './renderer/pages/**/*.{js,ts,jsx,tsx}',
    './renderer/components/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Script/Paper theme - Light
        paper: {
          50: '#FFFEF9',
          100: '#FAF8F5',
          200: '#F5F2EB',
          300: '#E8E4DC',
          400: '#D4CFC5',
        },
        ink: {
          primary: '#1A1A1A',
          secondary: '#4A4A4A',
          muted: '#7A7A7A',
        },
        // Dark mode colors
        dark: {
          bg: '#121212',        // より深い黒にしてコントラストを確保
          surface: '#1E1E1E',   // わずかに明るいグレー
          elevated: '#2D2D2D',  // さらに明るいグレー
          border: '#404040',    // 境界線を見やすく
          text: '#F9FAFB',      // ほぼ白 (gray-50)
          muted: '#A3A3A3',     // 明るいグレー (gray-400) - 以前よりかなり明るく
        },
        accent: {
          gold: '#C9A227',
          goldLight: '#D4B84A',
          goldDark: '#A88B1C',
          burgundy: '#722F37',
          burgundyLight: '#8B3A44',
        },
        speaker: {
          1: '#3B82F6',  // Blue
          2: '#10B981',  // Green
          3: '#F59E0B',  // Amber
          4: '#EF4444',  // Red
          5: '#8B5CF6',  // Purple
          6: '#EC4899',  // Pink
        }
      },
      fontFamily: {
        heading: ['Cormorant Garamond', 'serif'],
        body: ['EB Garamond', 'Noto Serif JP', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'script-title': ['2.5rem', { lineHeight: '1.2', letterSpacing: '0.02em' }],
        'script-heading': ['1.5rem', { lineHeight: '1.4', letterSpacing: '0.01em' }],
        'script-speaker': ['0.875rem', { lineHeight: '1.5', letterSpacing: '0.05em', fontWeight: '600' }],
        'script-body': ['1.125rem', { lineHeight: '1.8' }],
        'script-timestamp': ['0.75rem', { lineHeight: '1.5' }],
      },
      boxShadow: {
        'script': '0 2px 8px rgba(26, 26, 26, 0.08)',
        'script-hover': '0 4px 16px rgba(26, 26, 26, 0.12)',
      },
      borderRadius: {
        'script': '4px',
      },
    },
  },
  plugins: [],
}
