// WCAG 2.x contrast check for every text/background pair used in styles.css.
const hex = h => h.replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255);
const lum = c => { const [r, g, b] = hex(c).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs = [
  ['mine bubble text', '#ffffff', '#4338ca'], ['mine bubble meta', '#e0e7ff', '#4338ca'],
  ['other bubble text', '#f1f5f9', '#1e293b'], ['other author', '#7dd3fc', '#1e293b'], ['other meta', '#cbd5e1', '#1e293b'],
  ['body text', '#e7ecf7', '#0b1020'], ['muted on bg', '#b4bfd6', '#0b1020'], ['muted on panel', '#b4bfd6', '#131a2e'],
  ['primary button', '#04121c', '#38bdf8'], ['accent on panel', '#38bdf8', '#131a2e'], ['retry button', '#ffffff', '#7f1d1d'],
  ['error text', '#fca5a5', '#131a2e'], ['eyebrow', '#4ade80', '#131a2e']
];
let fail = 0;
for (const [name, fg, bg] of pairs) { const r = ratio(fg, bg); if (r < 4.5) fail++; console.log(`${r >= 4.5 ? 'PASS' : 'FAIL'} ${r.toFixed(2)}:1  ${name}`); }
process.exit(fail ? 1 : 0);
