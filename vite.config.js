import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// https://vite.dev/config/
export default defineConfig({
    plugins: [
        tailwindcss(),
        react(),
    ],
    server: {
        port: 3000,
        strictPort: true,
        proxy: {
            '/api': {
                target: process.env.VITE_DEV_API_TARGET || 'http://localhost:4000',
                changeOrigin: true,
                secure: false,
            },
        },
    },
    preview: {
        port: 3000,
    },
});
