export const BACKEND_URL = (
    import.meta.env.VITE_BACKEND_URL || 'http://localhost:8890'
).replace(/\/+$/, '');

export function apiUrl(path: string): string {
    return `${BACKEND_URL}${path}`;
}