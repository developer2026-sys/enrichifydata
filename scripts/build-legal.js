const fs = require('fs'); const { marked } = require('marked') /* npm i marked@14 */;
const root = '/home/claude/enrichifydata';
const src = fs.readFileSync(`${root}/legal/index.html`, 'utf8');
const style = src.match(/<style>[\s\S]*?<\/style>/)[0].replace('</style>', `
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
const footer = src.match(/<footer>[\s\S]*?<\/footer>/)[0].replace('<span>&copy; 2026 EnrichifyData LLC.</span>', '<span>&copy; 2026 EnrichifyData LLC. <a href="/legal/terms">Terms</a> &middot; <a href="/legal/privacy">Privacy</a> &middot; <a href="/legal/dpa">DPA</a> &middot; <a href="/legal/aup">Acceptable Use</a></span>');
const docs = [['terms', 'Terms of Service'], ['privacy', 'Privacy Policy'], ['dpa', 'Data Processing Addendum'], ['aup', 'Acceptable Use Policy']];
const nav = (k) => `<nav class="docnav">${docs.map(([d, t]) => `<a href="/legal/${d}"${d === k ? ' class="on"' : ''}>${t}</a>`).join('')}</nav>`;
const page = (title, body, k) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${title} | LEO by Enrichify</title><meta name="description" content="${title} for LEO by Enrichify, operated by EnrichifyData LLC." />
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
const idx = `<h1>LEO legal</h1><p class="eff">Effective December 1, 2026.</p><p>These documents govern use of LEO by Enrichify, operated by EnrichifyData LLC, 12175 Visionary Way, Fishers, Indiana 46038. Questions go to <a href="mailto:support@enrichifydata.com">support@enrichifydata.com</a>.</p><ul>${docs.map(([d, t]) => `<li><a href="/legal/${d}">${t}</a></li>`).join('')}</ul>`;
fs.writeFileSync(`${root}/legal/index.html`, page('LEO Legal', idx, ''));
console.log('built', fs.readdirSync(`${root}/legal`));
