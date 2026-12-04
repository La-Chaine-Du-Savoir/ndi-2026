declare const __ASSETS_DIR__: string | undefined;

/**
 * Dossier d'assets dans `public/` injecté au moment du build via la variable d'environnement
 * `ASSETS_DIR` (`assets` par défaut, ex. `assets-slow` pour le build lite).
 */
export const ASSETS_DIR: string =
  typeof __ASSETS_DIR__ === 'string' && __ASSETS_DIR__.trim().length > 0
    ? __ASSETS_DIR__.trim().replace(/^\/+|\/+$/g, '')
    : 'assets';

/** Construit l'URL relative d'une ressource située dans le dossier d'assets actif. */
export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${ASSETS_DIR}/${clean}`;
}
