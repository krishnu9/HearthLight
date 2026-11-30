/**
 * Vite resolves `.css` imports during the build and the dev server.
 * Vitest stubs them. This declaration keeps `tsc --noEmit` happy without `vite/client`.
 */
declare module '*.css';
