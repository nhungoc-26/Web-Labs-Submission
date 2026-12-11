// Local CI gate: runs both audit tools against lab6/exercise (all 3 sprints) and exits 1 on any finding.
import path from 'node:path';
import { auditWcagButtons } from './tools/auditWcagButtons.js';
import { checkEnvLeaks } from './tools/checkEnvLeaks.js';

const root = path.resolve(process.argv[2] ?? '.');
// Deliberately planted defects live here for the Sprint 3 demo – excluded from the repo gate.
const exclude = [path.relative(root, path.resolve(import.meta.dirname, '../test/fixtures')).split(path.sep).join('/')];

const results = await Promise.all([
  checkEnvLeaks(root, root, exclude).then((r) => ({ tool: 'check_env_leaks', ...r })),
  auditWcagButtons(root, root, exclude).then((r) => ({ tool: 'audit_wcag_buttons', ...r })),
]);

let failed = false;
for (const { tool, findings, scannedFiles } of results) {
  console.warn(`${findings.length ? '✗' : '✓'} ${tool}: ${findings.length} finding(s), ${scannedFiles} files scanned`);
  for (const f of findings) console.warn(`   [${f.severity}] ${f.rule} ${f.file}:${f.line} – ${f.message}`);
  failed ||= findings.length > 0;
}
process.exit(failed ? 1 : 0);
