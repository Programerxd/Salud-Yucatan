/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	theme: {
		extend: {
			colors: {
				primary: {
					DEFAULT: '#0D9488', // Teal-600
					hover: '#0F766E',   // Teal-700
				},
				accent: '#F97316',      // Naranja
				bg: '#F8FAFC',          // Slate-50
			},
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            }
		},
	},
	plugins: [],
}