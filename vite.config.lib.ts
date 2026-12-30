import { defineConfig, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  publicDir: false,
  plugins: [react(), {
    name: 'compact-es-modules',
    enforce: 'post',
    async generateBundle(output, bundle) {
      if (output.format !== 'es') return;
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const result = await transformWithEsbuild(chunk.code, chunk.fileName, {
          format: 'esm', target: 'es2020', minify: true
        });
        chunk.code = result.code;
      }
    }
  }],
  build: {
    outDir: 'lib',
    emptyOutDir: false,
    lib: {
      entry: {
        index: resolve('src/index.ts'),
        'react/index': resolve('src/react/index.ts'),
        'core/index': resolve('src/core/index.ts'),
        motions: resolve('src/core/animations/motions.ts'),
        static: resolve('src/static.tsx')
      },
      formats: ['es', 'cjs'],
      fileName: (format, name) => name + (format === 'es' ? '.js' : '.cjs')
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: {
        banner: chunk => ['index', 'react/index'].includes(chunk.name) ? '"use client";' : ''
      }
    }
  }
});
