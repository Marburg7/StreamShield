#!/usr/bin/env node
/**
 * StreamShield — Build Output, Manifest V3, Permissions & Security Validator
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_CS_KEYS = new Set([
  'matches', 'exclude_matches', 'js', 'css', 'run_at', 'all_frames', 'match_about_blank', 'match_origin_as_fallback', 'world'
]);

const errors = [];
function check(cond, msg) {
  if (!cond) errors.push(msg);
}

for (const target of ['dev', 'prod']) {
  const dir = path.join(ROOT, 'dist', target);
  check(fs.existsSync(dir), `Missing compiled build directory: dist/${target}`);
  if (!fs.existsSync(dir)) continue;

  const manifestPath = path.join(dir, 'manifest.json');
  check(fs.existsSync(manifestPath), `Missing dist/${target}/manifest.json`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  check(manifest.manifest_version === 3, `dist/${target}: manifest_version must be 3`);
  check(Boolean(manifest.background?.service_worker), `dist/${target}: missing service_worker`);

  const permHosts = manifest.host_permissions || [];
  check(!permHosts.includes('<all_urls>') && !permHosts.includes('*://*/*'), `dist/${target}: host_permissions must not be broad`);

  for (const cs of manifest.content_scripts || []) {
    check(!cs.matches.includes('<all_urls>') && !cs.matches.includes('*://*/*'), `dist/${target}: content_scripts must be site-specific`);
    for (const k of Object.keys(cs)) {
      check(ALLOWED_CS_KEYS.has(k), `dist/${target}: unsupported content_scripts key "${k}"`);
    }
  }

  const assets = [
    manifest.background?.service_worker,
    manifest.action?.default_popup,
    manifest.options_page,
    ...Object.values(manifest.icons || {}),
    ...Object.values(manifest.action?.default_icon || {}),
    ...(manifest.content_scripts || []).flatMap((cs) => [...(cs.js || []), ...(cs.css || [])])
  ].filter(Boolean);

  for (const rel of assets) {
    const full = path.join(dir, rel);
    check(fs.existsSync(full), `dist/${target}: missing referenced file ${rel}`);
    if (rel.endsWith('.js') && fs.existsSync(full)) {
      try {
        execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
      } catch (err) {
        errors.push(`dist/${target}: syntax error in ${rel}: ${err.stderr?.toString() || err.message}`);
      }
      const code = fs.readFileSync(full, 'utf8');
      check(!/\beval\s*\(/.test(code), `dist/${target}: disallowed eval() in ${rel}`);
      check(!/\bnew\s+Function\s*\(/.test(code), `dist/${target}: disallowed new Function() in ${rel}`);
      check(!/\bfetch\s*\(/.test(code), `dist/${target}: unexpected external fetch() in ${rel}`);
      check(!/\bXMLHttpRequest\b/.test(code), `dist/${target}: unexpected XMLHttpRequest in ${rel}`);
    }
  }
}

if (errors.length > 0) {
  console.error('StreamShield validation FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log('StreamShield validation PASSED for dist/dev and dist/prod.');
