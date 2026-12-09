import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: { colors: { ink: '#0b0b0b', ivory: '#f6f2ea', silver: '#b8bcc2' }, fontFamily: { display: ['Georgia', 'serif'] } } },
  plugins: [],
};
export default config;
