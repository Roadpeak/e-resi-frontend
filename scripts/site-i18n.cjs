/**
 * Lists the English text people see on the site, for the hand-written site
 * translations (apps/web/lib/i18n/site). Run from the repo root:
 *   node scripts/site-i18n.cjs extract   rewrites source.json
 *   node scripts/site-i18n.cjs check     lists text each language is missing
 * Admin, the legal pages and the guides stay in English and are left out.
 */
const path0 = require('path');
const WEB = path0.join(__dirname, '../apps/web');
const ts = require(path0.join(__dirname, '../node_modules/typescript'));
const fs = require('fs'), path = require('path');
const fs0 = require('fs');
const SKIP_COMPONENTS = ['admin', 'film', 'transitions', 'analytics'];
const SKIP_APP = ['(admin)', 'api', 'film', 'sitemaps', 'sitemap.xml', 'brand-mark', 'files'];
const SKIP_MARKETING = ['privacy', 'terms', 'guides'];
const SKIP_LIB = ['i18n', 'guides.ts', 'api', 'seo', 'stores', 'tour'];
const roots = [];
for (const d of fs0.readdirSync(path0.join(WEB, 'components'))) if (!SKIP_COMPONENTS.includes(d)) roots.push(path0.join(WEB, 'components', d));
for (const d of fs0.readdirSync(path0.join(WEB, 'app'))) {
  const p = path0.join(WEB, 'app', d);
  if (!fs0.statSync(p).isDirectory() || SKIP_APP.includes(d)) continue;
  if (d === '(marketing)') { for (const x of fs0.readdirSync(p)) if (!SKIP_MARKETING.includes(x)) roots.push(path0.join(p, x)); }
  else roots.push(p);
}
for (const d of fs0.readdirSync(path0.join(WEB, 'lib'))) if (!SKIP_LIB.includes(d)) roots.push(path0.join(WEB, 'lib', d));
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) { if (!/node_modules|\.next|film|__tests__/.test(p)) walk(p); } else if (/\.tsx?$/.test(f) && !/\.d\.ts$|\.test\.|zh\.ts$|opengraph|sitemap|robots/.test(f)) files.push(p); } };
roots.forEach((r) => fs.statSync(r).isDirectory() ? walk(r) : (/\.tsx?$/.test(r) && files.push(r)));
const out = new Map();
const NONUI = /^(className|href|src|key|id|type|name|rel|target|role|method|htmlFor|style|d|viewBox|fill|stroke|as|variant|size|tone|mode|lang|dir|accept|autoComplete|inputMode|pattern|section|tab|kind|status|icon|color|queryKey|path|basePath|templateKey)$/;
const looksUI = (s) => /[A-Za-z]{2,}/.test(s) && /[a-z]/.test(s) && !/^[a-z0-9_.\-\/:#?=&%@*]+$/.test(s) && !/^(https?:|\/|\.|#|@|data:|mailto:|tel:)/.test(s) && !/\b(flex|grid|px-|py-|text-\[|bg-|rounded|items-center|w-full|h-\d|mt-\d|gap-)/.test(s) && !/^[A-Z0-9_]+$/.test(s) && s.length < 600;
const skipCtx = (n) => {
  for (let p = n.parent; p; p = p.parent) {
    if (ts.isVariableDeclaration(p) && /^(metadata|BASE|META|SEO|LD|jsonLd|schema)$/i.test(p.name.getText())) return true;
    if (ts.isFunctionDeclaration(p) && p.name && /generateMetadata|jsonLd|JsonLd/.test(p.name.text)) return true;
    if (ts.isCallExpression(p) && /^(console\.\w+|JsonLd|breadcrumbs|itemList|pagedMetadata)$/.test(p.expression.getText())) return true;
    if (ts.isNewExpression(p) && /Error$/.test(p.expression.getText())) return true;
    if (ts.isJsxAttribute(p) && p.name.getText() === 'data' && /JsonLd/.test(p.parent.parent.getText().slice(0, 12))) return true;
  }
  return false;
};
for (const f of files) {
  const src = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const add = (s) => { s = s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&hellip;/g, '…').replace(/\s+/g, ' ').trim(); if (!s.includes(' ') && (/^[a-z]+X?\(|^(in|out)\./.test(s) || /[?&=#_]|^\+|\.\w|^\{\w+\}[a-z]|\{\w+\}(px|ms|vh)$|^[a-z]+=|[A-Z]{3,}:/.test(s))) return; if (s.split(' ').every((w) => /[-:[\]]/.test(w) && !/^[A-Z]/.test(w)) || /^[\w-]+(,[\w:-]+)+$/.test(s) || /\{\d\}\//.test(s) || /^\{\d\}$/.test(s) || /var\(--|\d(px|vw|vh|rem|ms)\b|rgba?\(|#[0-9a-f]{3,6}\b|\[\d|^[a-z]+[A-Z]\w*$|^[a-z-]+:[a-z]/i.test(s)) return; if (looksUI(s)) { if (!out.has(s)) out.set(s, new Set()); out.get(s).add(f); } };
  const visit = (n) => {
    if (ts.isJsxText(n)) add(n.text);
    else if (ts.isTemplateExpression(n) && skipCtx(n)) {}
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      const p = n.parent;
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference?.(p)) {}
      else if (ts.isJsxAttribute(p) && NONUI.test(p.name.getText())) {}
      else if (ts.isPropertyAssignment(p) && p.initializer === n && NONUI.test(p.name.getText())) {}
      else if (ts.isCallExpression(p) && /^(cn|clsx|require|fetch|get|post|put|patch|delete|getItem|setItem|removeItem|querySelector|addEventListener|startsWith|endsWith|includes|split|replace|test|match|router\.push|push|replace|useSearchParams|redirect|notFound)$/.test((p.expression.name ?? p.expression).getText().split('.').pop())) {}
      else if (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(p.operatorToken.kind)) {}
      else if (ts.isCaseClause(p) || ts.isLiteralTypeNode(p) || ts.isElementAccessExpression(p)) {}
      else if (skipCtx(n)) {}
      else add(n.text);
    } else if (ts.isTemplateExpression(n)) {
      // `${count} homes` -> "{count} homes" style key, roughly
      let s = n.head.text; n.templateSpans.forEach((sp, i) => { s += `{${i}}` + sp.literal.text; }); if (!/className|px-|text-\[/.test(s)) add(s);
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}
const arr = [...out.keys()].sort((x, y) => x.localeCompare(y));
const SITE = path0.join(WEB, 'lib/i18n/site');
const mode = process.argv[2] ?? 'check';
if (mode === 'extract') {
  fs0.writeFileSync(path0.join(SITE, 'source.json'), JSON.stringify(arr, null, 1) + '\n');
  console.log(`source.json: ${arr.length} phrases from ${files.length} files`);
} else {
  const dir = path0.join(WEB, 'public/i18n');
  let bad = 0;
  for (const f of fs0.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const dict = JSON.parse(fs0.readFileSync(path0.join(dir, f), 'utf8'));
    const missing = arr.filter((s) => !(s in dict));
    if (missing.length) bad++;
    console.log(`${f.replace('.json', '')}: ${arr.length - missing.length}/${arr.length}${missing.length ? `, missing e.g. ${missing.slice(0, 5).map((m) => JSON.stringify(m)).join(', ')}` : ''}`);
  }
  process.exitCode = bad ? 1 : 0;
}
