import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  // Note: dts disabled due to better-sqlite3 type resolution issues with tsup rollup-dts
  // TypeScript users can use source types directly or run tsc --emitDeclarationOnly
  dts: false,
  sourcemap: true,
  clean: true,
  splitting: false,
  external: ['pg-native', 'better-sqlite3'],
});
