/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'quiz-bg': '#46178f', // Kahoot-like purple
                'quiz-red': '#ff3355',
                'quiz-blue': '#2d9da6', // actually usually blue
                'quiz-yellow': '#ffa602',
                'quiz-green': '#26890c',
            },
            fontFamily: {
                sans: ['Poppins', 'Montserrat', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
