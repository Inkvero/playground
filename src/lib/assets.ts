/** Where the runtime files of the Inkvero components are served (see scripts/assets-key.mjs). */
export const ASSETS: string = typeof __INKVERO_ASSETS__ === 'string' ? __INKVERO_ASSETS__ : '/inkvero/';
