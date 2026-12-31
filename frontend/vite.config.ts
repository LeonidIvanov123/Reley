import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), 'VITE_');

    const backendUrl = (
        env.VITE_BACKEND_URL || 'http://localhost:8890'
    ).replace(/\/+$/, '');

    const backendWsUrl = backendUrl.replace(/^http/, 'ws');

    return {
        // devtools: { apply: 'serve' },
        plugins: [react()],
        server: {
            proxy: {
                '/rest-api': {
                    target: backendUrl,
                    changeOrigin: true,
                },
                '/api': {
                    target: backendUrl,
                    changeOrigin: true,
                },
                '/ws': {
                    target: backendWsUrl,
                    ws: true,
                },
            },
        },
    };
});