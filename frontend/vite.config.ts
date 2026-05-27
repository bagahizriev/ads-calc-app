import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    // Раскомментируйте и измените на имя вашего репозитория для GitHub Pages
    // base: '/your-repo-name/',
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
});
