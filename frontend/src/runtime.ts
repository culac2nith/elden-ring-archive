export const hosted = import.meta.env.MODE === 'pages';
export function siteAsset(path: string) { return import.meta.env.BASE_URL + path.replace(/^\/+/, ''); }
