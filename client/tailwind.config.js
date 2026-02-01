/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'quiz-bg': '#B5C7EB',
                // User provided palette
                'pastel-1': '#B5C7EB', // Periwinkle
                'pastel-2': '#9EF0FF', // Cyan
                'pastel-3': '#A4A5F5', // Lavender
                'pastel-4': '#8E70CF', // Purple

                'quiz-primary': '#8E70CF',
                'quiz-secondary': '#A4A5F5',
            },
            fontFamily: {
                sans: ['Outfit', 'sans-serif'],
            },
            animation: {
                'float': 'float 6s ease-in-out infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-20px)' },
                }
            }
        },
    },
    plugins: [],
}
