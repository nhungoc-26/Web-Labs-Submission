// Copies the single-source shared modules (schemas, sanitizer, appeal template)
// from the server so client validation === server validation.
import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const from = fileURLToPath(new URL('../../server/src/shared/', import.meta.url));
const to = fileURLToPath(new URL('../src/shared/', import.meta.url));
if (existsSync(from)) {
  cpSync(from, to, { recursive: true });
  console.log('[sync-shared] server/src/shared → client/src/shared');
} else {
  console.log('[sync-shared] server folder not found; using committed copy');
}
