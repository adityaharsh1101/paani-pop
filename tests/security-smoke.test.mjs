import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
let checks = 0;
function ok(name, cond) {
  assert.ok(cond, name);
  checks += 1;
}

// 1. Playbook and assessment report exist
ok('PRODUCTION_READINESS.md exists', fs.existsSync(path.join(root, 'PRODUCTION_READINESS.md')));
ok('docs/production-readiness-assessment.md exists', fs.existsSync(path.join(root, 'docs', 'production-readiness-assessment.md')));

// 2. Placeholder .env.example exists
ok('.env.example exists', fs.existsSync(path.join(root, '.env.example')) || fs.existsSync(path.join(root, '.env.local.example')));

// 3. No real .env files tracked in git
const tracked = execSync('git ls-files', { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
const envLeaks = tracked.filter((f) => /(^|\/)\.env(\..+)?$/.test(f) && !f.endsWith('.example'));
ok(`No tracked .env files (found: ${envLeaks.join(', ')})`, envLeaks.length === 0);

// 4. firestore.rules fail-closed baseline (no unrestricted allow read, write: if true)
const rulesPath = path.join(root, 'firestore.rules');
if (fs.existsSync(rulesPath)) {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  ok('No unrestricted allow read, write: if true in firestore.rules', !/allow\s+(read,\s*write|write)\s*:\s*if\s+true\s*;/.test(rules));
}

// 5. firebase.json valid JSON and has baseline security headers
const fbPath = path.join(root, 'firebase.json');
if (fs.existsSync(fbPath)) {
  const raw = fs.readFileSync(fbPath, 'utf8').replace(/^\uFEFF/, '');
  const fb = JSON.parse(raw);
  ok('firebase.json parses cleanly', typeof fb === 'object' && fb !== null);
  const hosting = Array.isArray(fb.hosting) ? fb.hosting[0] : fb.hosting;
  if (hosting) {
    ok('firebase.json defines hosting headers', Array.isArray(hosting.headers) && hosting.headers.length > 0);
  }
}

console.log(`SECURITY_SMOKE_PASS=${checks}`);
