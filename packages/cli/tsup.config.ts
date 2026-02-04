import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  // CLI is an executable, not a library - no need for type declarations
  dts: false,
  clean: true,
  sourcemap: true,
  // Shebang is in source file, no need to add via banner
});
