import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    core: 'src/core.ts',
    memory: 'src/memory.ts',
    orchestrator: 'src/orchestrator.ts',
    gateway: 'src/gateway.ts',
    browser: 'src/browser.ts',
    ide: 'src/ide.ts',
    api: 'src/api.ts',
    auth: 'src/auth.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  treeshake: true,
  external: [
    '@cnidarian/core',
    '@cnidarian/memory',
    '@cnidarian/orchestrator',
    '@cnidarian/gateway',
    '@cnidarian/browser',
    '@cnidarian/ide',
    '@cnidarian/api',
    '@cnidarian/auth',
  ],
});
