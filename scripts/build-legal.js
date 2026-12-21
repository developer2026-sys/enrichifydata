const fs = require('fs'); const crypto = require('crypto');
// The version every user accepts. Bump it with any change to terms, privacy, aup or dpa, and set the same
// TERMS_VERSION in the LEO app. Each version is archived once and never overwritten.
const VERSION = '2026-12-21-2'; const { marked } = require('marked') /* npm i marked@14 */;
const root = process.env.SITE_ROOT || '/home/claude/enrichifydata';
const src = fs.readFileSync(`${root}/legal/terms.html`, 'utf8'); // terms.html holds one clean copy of the legal styles
const baseStyle = src.match(/<style>[\s\S]*?<\/style>/)[0];
const style = baseStyle.includes('.legal h1 {') ? baseStyle : baseStyle.replace('</style>', `
  .legal h1 { font-family:Oswald,"Century Gothic",sans-serif; text-transform:uppercase; font-weight:400; font-size:40px; letter-spacing:.02em; margin:10px 0 6px; line-height:1.1; }
  .legal h2 { font-size:20px; margin:32px 0 10px; color:var(--ink); }
  .legal p, .legal li { color:var(--ink-2); font-size:16px; margin:10px 0; }
  .legal ul, .legal ol { padding-left:22px; }
  .legal a { color:var(--blue); }
  .legal table { width:100%; border-collapse:collapse; margin:14px 0; font-size:15px; }
  .legal th, .legal td { text-align:left; border-bottom:1px solid var(--line); padding:9px 10px; vertical-align:top; color:var(--ink-2); }
  .legal th { color:var(--ink); background:var(--bg); }
  .legal .docnav { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 24px; }
  .legal .docnav a { text-decoration:none; font-size:14px; font-weight:700; padding:7px 12px; border:1px solid var(--line); border-radius:999px; color:var(--ink-2); }
  .legal .docnav a.on { background:var(--grad); color:#fff; border-color:transparent; }
  .legal .eff { color:var(--muted); font-size:14px; }
</style>`);
const header = src.match(/<header>[\s\S]*?<\/header>/)[0].replace('href="#join">Join the waitlist', 'href="/leo/#/signup">Start free trial').replace('href="/waitlist">Join the waitlist', 'href="/leo/#/signup">Start free trial');
const footer = src.match(/<footer>[\s\S]*?<\/footer>/)[0].replace('<span>&copy; 2026 Enrichify LLC.</span>', '<span>&copy; 2026 Enrichify LLC. <a href="/legal/terms">Terms</a> &middot; <a href="/legal/privacy">Privacy</a> &middot; <a href="/legal/dpa">DPA</a> &middot; <a href="/legal/aup">Acceptable Use</a></span>');
const docs = [['terms', 'Terms of Service'], ['privacy', 'Privacy Policy'], ['dpa', 'Data Processing Addendum'], ['aup', 'Acceptable Use Policy'], ['text-alerts', 'Text alerts']];
const nav = (k, list = docs) => `<nav class="docnav">${list.map(([d, t]) => `<a href="/legal/${d}"${d === k ? ' class="on"' : ''}>${t}</a>`).join('')}</nav>`;
const page = (title, body, k) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${title} | LEO by Enrichify</title><meta name="description" content="${title} for LEO by Enrichify, operated by Enrichify LLC." />
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@300;400;500&family=Questrial&display=swap" rel="stylesheet" />
${style}</head><body>
${header}
<section><div class="wrap legal" style="max-width:820px">
<span class="label">Legal</span>
${nav(k)}
${body}
</div></section>
${footer}
</body></html>
`;
fs.mkdirSync(`${root}/legal`, { recursive: true });
for (const [k, t] of docs) {
  let md = fs.readFileSync(`${root}/legal-src/${k}.md`, 'utf8');
  if (/\[(Effective|Privacy contact|Business address|Pricing|Breach|Counsel)/.test(md) || /DRAFT/.test(md)) throw new Error(`placeholder left in ${k}`);
  let html = marked.parse(md).replace(/<p>Effective date:/, '<p class="eff">Effective date:');
  fs.writeFileSync(`${root}/legal/${k}.html`, page(`LEO ${t}`, html, k));
}
// Revised documents published ahead of their effective date (Jan 6, 2027).
const next = [['terms-2027', 'Terms of Service'], ['privacy-2027', 'Privacy Policy'], ['dpa-2027', 'Data Processing Addendum'], ['aup', 'Acceptable Use Policy']];
for (const [k, t] of next.slice(0, 3)) {
  const md = fs.readFileSync(`${root}/legal-src/${k}.md`, 'utf8');
  if (/\[(Effective|Privacy contact|Business address|Pricing|Breach|Counsel|Or:|Attorney)/.test(md) || /DRAFT/.test(md)) throw new Error(`placeholder left in ${k}`);
  const html = marked.parse(md).replace(/<p>Effective date:/, '<p class="eff">Effective date:');
  fs.writeFileSync(`${root}/legal/${k}.html`, page(`LEO ${t} (effective January 6, 2027)`, html, k).replace(nav(k), nav(k, next)));
}
const idx = `<h1>LEO legal</h1><p class="eff">Version ${VERSION}, effective December 21, 2026. <a href="/legal/archive">Earlier versions</a>.</p><p>These documents govern use of LEO by Enrichify, operated by Enrichify LLC, 12175 Visionary Way, Fishers, Indiana 46038. Questions go to <a href="mailto:support@enrichifydata.com">support@enrichifydata.com</a>.</p><ul>${docs.map(([d, t]) => `<li><a href="/legal/${d}">${t}</a></li>`).join('')}</ul>`;
fs.writeFileSync(`${root}/legal/index.html`, page('LEO Legal', idx, ''));
console.log('built', fs.readdirSync(`${root}/legal`));

// ---------- Archive: the exact text of each accepted version, with a fingerprint (sha256 of the source) ----------
const archived = ['terms', 'privacy', 'aup', 'dpa'];
const manPath = `${root}/legal/versions.json`;
const man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { versions: {} };
const fp = Object.fromEntries(archived.map((k) => [k, crypto.createHash('sha256').update(fs.readFileSync(`${root}/legal-src/${k}.md`)).digest('hex')]));
const dir = `${root}/legal/archive/${VERSION}`;
if (man.versions[VERSION]) {
  for (const k of archived) if (man.versions[VERSION][k] !== fp[k]) throw new Error(`${k} changed but version ${VERSION} is already archived: bump VERSION`);
} else {
  fs.mkdirSync(dir, { recursive: true });
  for (const [k, t] of docs.filter(([d]) => archived.includes(d))) {
    fs.copyFileSync(`${root}/legal-src/${k}.md`, `${dir}/${k}.md`);
    fs.writeFileSync(`${dir}/${k}.html`, fs.readFileSync(`${root}/legal/${k}.html`, 'utf8').replace('<span class="label">Legal</span>', `<span class="label">Legal archive: version ${VERSION}</span>`));
  }
  man.versions[VERSION] = fp;
}
man.current = VERSION;
fs.writeFileSync(manPath, JSON.stringify(man, null, 2) + '\n');
const arch = Object.keys(man.versions).sort().reverse().map((v) => `<h2>Version ${v}${v === VERSION ? ' (current)' : ''}</h2><ul>${archived.map((k) => `<li><a href="/legal/archive/${v}/${k}">${Object.fromEntries(docs)[k]}</a> <span class="eff">sha256 ${man.versions[v][k]}</span></li>`).join('')}</ul>`).join('');
fs.writeFileSync(`${root}/legal/archive/index.html`, page('LEO Legal Archive', `<h1>LEO legal archive</h1><p>Every version of the LEO Terms of Service, Privacy Policy, Acceptable Use Policy and Data Processing Addendum that users have accepted. Each fingerprint is the SHA-256 of that document's source text, and LEO stores it with every acceptance.</p>${arch}`, ''));
console.log('archived', VERSION, fp);
