#!/usr/bin/env node
/**
 * Lists dashboard wording that has no Chinese translation yet.
 *
 *   node scripts/check-i18n.js          summary and the missing text
 *   node scripts/check-i18n.js --json   the missing text as JSON, to translate
 *
 * It reads every tr('…') in apps/web, plus labels kept in constants in files
 * that use tr, and compares them with apps/web/lib/i18n/zh.ts. It also checks
 * that each translation only uses placeholders its English has. Exits 1 if
 * anything is wrong. Constants may list a few strings that are never shown.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const WEB = path.join(__dirname, '../apps/web');
const LABELS = /^(label|title|description|desc|hint|sub|subtitle|sublabel|note|body|blurb|placeholder|heading|text|group|short|heroNote|badge|unitCountLabel|context)$/i;

// Labels for the dashboard that live in files with no tr() of their own.
const CONSTANTS = /lib\/(branding\/(templates|theme)|onboarding\/(catalog|development-types)|api\/(deals|leads|support))\.ts$|dashboard\/propertySections\.ts$/;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.name === 'node_modules' || e.name.startsWith('.') || e.name === 'i18n') return [];
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : /\.tsx?$/.test(e.name) ? [p] : [];
});
const parse = (f) => ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);

const zh = new Map();
(function read(n) {
  if (ts.isPropertyAssignment(n) && ts.isStringLiteralLike(n.initializer)) zh.set(n.name.text, n.initializer.text);
  ts.forEachChild(n, read);
})(parse(path.join(WEB, 'lib/i18n/zh.ts')));
const norm = (s) => s.replace(/_/g, ' ').trim().toLowerCase();
const loose = new Set([...zh.keys()].map(norm));

const used = new Map();
const note = (text, f) => { if (/[A-Za-z]{2}/.test(text) && !/^var\(--/.test(text) && !used.has(text)) used.set(text, path.relative(WEB, f)); };
const insideFunction = (n) => { for (let p = n.parent; p; p = p.parent) if (ts.isFunctionLike(p)) return true; return false; };

for (const f of ['app', 'components', 'lib'].flatMap((d) => walk(path.join(WEB, d)))) {
  const src = fs.readFileSync(f, 'utf8');
  if (!/i18n'/.test(src) && !CONSTANTS.test(f)) continue;
  (function visit(n) {
    if (ts.isCallExpression(n) && n.expression.getText() === 'tr' && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) {
      note(n.arguments[0].text, f);
    }
    if (ts.isPropertyAssignment(n) && LABELS.test(n.name.text ?? '') && ts.isStringLiteralLike(n.initializer) && !insideFunction(n)) {
      note(n.initializer.text, f);
    }
    ts.forEachChild(n, visit);
  })(parse(f));
}

const missing = [...used].filter(([k]) => !zh.has(k) && !loose.has(norm(k)));
const holes = (s) => new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
const broken = [...zh].filter(([k, v]) => { const have = holes(k); return [...holes(v)].some((h) => !have.has(h)); });

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(missing.map(([k]) => k), null, 1));
} else {
  for (const [k, f] of missing) console.log(`missing  ${f}\n         ${k}`);
  for (const [k] of broken) console.log(`bad placeholder in the translation of: ${k}`);
  console.log(`${used.size} strings used, ${missing.length} missing, ${broken.length} with bad placeholders`);
}
process.exitCode = missing.length || broken.length ? 1 : 0;
