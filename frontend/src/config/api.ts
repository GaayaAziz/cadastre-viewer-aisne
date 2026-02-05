/**
 * Configuration API (Frontend)
 * ----------------------------
 * Centralise l’URL du backend pour éviter les `http://localhost:3000` dispersés dans les composants.
 *
 * - En développement, Vite lit les variables d’environnement préfixées par `VITE_`
 *   depuis `.env`, `.env.local`, etc.
 * - En production, cette variable peut pointer vers l’URL de l’API déployée.
 *
 * Exemple:
 *   VITE_API_BASE_URL=http://localhost:3000
 */
export const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000';

/**
 * Construit une URL absolue vers l'API en gérant proprement les slashs:
 * - Supprime le slash final de l'API_BASE (ex: http://localhost:3000/)
 * - Force `path` à commencer par un slash (ex: /parcelles)
 */
export function apiUrl(path: string) {
  const base = API_BASE.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}
