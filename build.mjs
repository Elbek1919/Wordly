import { build } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/main.jsx'], bundle: true, minify: true, outdir: 'dist/assets',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, loader: { '.js': 'jsx' },
});
await cp('public', 'dist', { recursive: true });
console.log('Build tayyor: dist/');
