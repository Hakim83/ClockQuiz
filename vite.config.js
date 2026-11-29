import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

// base './' makes the build work at https://<user>.github.io/<repo>/ with no extra setup
export default defineConfig({
  plugins: [solid()],
  base: './',
});
