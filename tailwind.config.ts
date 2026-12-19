import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: { colors: { ink: '#0b0b0b', ivory: '#f2ece1', silver: '#b8bcc2', accent: '#b08d57' }, fontFamily: { display: ['Georgia', 'serif'] } } },
  plugins: [],
};
export default config;
