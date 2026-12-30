/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.html', './src/**/*.partial'],
  theme: {
    extend: {
      colors: {
        void: '#06080b',
        panel: '#0d1117',
        cyanneon: '#22d3ee',
        emeraldneon: '#34d399'
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace']
      }
    }
  },
  plugins: []
}
