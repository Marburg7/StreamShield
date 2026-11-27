#!/usr/bin/env node
/**
 * StreamShield — TypeScript + esbuild Extension Builder
 * Produces both `dist/dev` (unminified + inline sourcemaps) and `dist/prod` (minified).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modeArg = process.argv.find((a) => a.startsWith('--mode='))?.split('=')[1] || 'all';
const modes = modeArg === 'all' ? ['dev', 'prod'] : [modeArg];

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function buildTarget(mode) {
  const isProd = mode === 'prod';
  const outDir = path.join(ROOT, 'dist', mode);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const entryPoints = {
    'background/service-worker': path.join(ROOT, 'src/background/service-worker.ts'),
    'content/content-entry': path.join(ROOT, 'src/content/content-entry.ts'),
    'popup/popup': path.join(ROOT, 'src/popup/popup.ts'),
    'settings/settings': path.join(ROOT, 'src/settings/settings.ts')
  };

  await esbuild.build({
    entryPoints,
    outdir: outDir,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome116'],
    minify: isProd,
    sourcemap: isProd ? false : 'inline',
    legalComments: 'none',
    define: {
      'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development')
    }
  });

  // Copy manifest, static assets, HTML, CSS
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  if (!isProd) {
    manifest.name = `${manifest.name} [DEV]`;
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

  copyDirRecursive(path.join(ROOT, 'assets'), path.join(outDir, 'assets'));
  copyDirRecursive(path.join(ROOT, 'styles'), path.join(outDir, 'styles'));

  fs.mkdirSync(path.join(outDir, 'popup'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'src/popup/popup.html'), path.join(outDir, 'popup/popup.html'));

  fs.mkdirSync(path.join(outDir, 'settings'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'src/settings/settings.html'), path.join(outDir, 'settings/settings.html'));

  console.log(`Built StreamShield (${mode}) -> ${outDir}`);
}

for (const mode of modes) {
  if (mode !== 'dev' && mode !== 'prod') {
    throw new Error(`Unknown build mode: ${mode}`);
  }
  await buildTarget(mode);
}
