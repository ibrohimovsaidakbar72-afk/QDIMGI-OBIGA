// Rasmlar yo'li. Oddiy rejimda fayl yo'li o'zi qaytadi; bitta faylli versiyada (build-single.mjs)
// rasmlar HTML ichiga data-URL sifatida joylanadi va shu yerdan olinadi.
export const asset = (path) => (globalThis.__ASSETS && globalThis.__ASSETS[path]) || path;
