import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0a0e0d',
          secondary: '#11161a',
          tertiary: '#1a2128',
        },
        border: {
          DEFAULT: '#232b33',
        },
        text: {
          primary: '#e8eef2',
          secondary: '#8a96a3',
          tertiary: '#4a5563',
        },
        accent: '#d4ff3a',
        bull: '#00d68f',
        bear: '#ff4757',
        warn: '#ffb547',
        info: '#4dabf7',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Space Grotesk', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
