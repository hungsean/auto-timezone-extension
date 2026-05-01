import * as esbuild from 'esbuild';
import { copyFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';

const isWatch = process.argv.includes('--watch');

if (!existsSync('dist')) await mkdir('dist', { recursive: true });

const buildOptions = {
  entryPoints: [
    { in: 'src/content.ts', out: 'content' },
    { in: 'src/background.ts', out: 'background' },
    { in: 'src/popup/popup.ts', out: 'popup' },
  ],
  bundle: true,
  outdir: 'dist',
  target: 'chrome120',
  format: 'iife',
  sourcemap: false,
  minify: false,
  logLevel: 'info',
};

await copyFile('src/tooltip.css', 'dist/tooltip.css');

if (isWatch) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  console.log('Watching for changes...');
} else {
  await esbuild.build(buildOptions);
  console.log('Build complete → dist/');
}
