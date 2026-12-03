import fs from 'fs';
import path from 'path';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rootDir = process.cwd();
const outDir = path.resolve(rootDir, '.tmp-singlefile');
const targetHtml = path.resolve(rootDir, 'public/prism-rift-ar.html');
const rootCopyHtml = path.resolve(rootDir, 'prism-rift-ar.html');

async function buildSingleFileHtml() {
  fs.rmSync(outDir, {recursive: true, force: true});

  await build({
    configFile: false,
    root: rootDir,
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
      __STANDALONE_HTML__: JSON.stringify(true),
    },
    build: {
      outDir,
      emptyOutDir: true,
      minify: 'esbuild',
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      lib: {
        entry: path.resolve(rootDir, 'src/standaloneEntry.tsx'),
        name: 'PrismRiftAR',
        formats: ['iife'],
        fileName: () => 'bundle.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  const files = fs.readdirSync(outDir);
  const jsFile = files.find((f) => f.endsWith('.js'));
  const cssFile = files.find((f) => f.endsWith('.css'));

  if (!jsFile) {
    throw new Error('Failed to locate compiled JS bundle for single-file HTML.');
  }

  const jsCode = fs
    .readFileSync(path.join(outDir, jsFile), 'utf8')
    .replace(/<\/script>/gi, '<\\/script>');
  const cssCode = cssFile
    ? fs.readFileSync(path.join(outDir, cssFile), 'utf8').replace(/<\/style>/gi, '<\\/style>')
    : '';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <title>Prism Rift AR</title>
    <meta name="description" content="Self-contained downloadable Augmented Reality arcade game." />
    <meta name="theme-color" content="#020617" />
    <style>${cssCode}</style>
  </head>
  <body class="bg-slate-950 text-slate-50 overflow-hidden select-none">
    <div id="root"></div>
    <script>${jsCode}</script>
  </body>
</html>
`;

  fs.mkdirSync(path.dirname(targetHtml), {recursive: true});
  fs.writeFileSync(targetHtml, html, 'utf8');
  fs.writeFileSync(rootCopyHtml, html, 'utf8');
  fs.rmSync(outDir, {recursive: true, force: true});

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Generated standalone HTML: ${targetHtml} (${sizeKb} KB)`);
}

buildSingleFileHtml().catch((err) => {
  console.error(err);
  process.exit(1);
});
