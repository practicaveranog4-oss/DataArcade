import { defineConfig } from 'vite';

// GitHub Pages publica el sitio en https://<usuario>.github.io/DataArcade/,
// por eso `base` debe ser el nombre del repositorio (respetando mayúsculas).
export default defineConfig({
  base: '/DataArcade/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
