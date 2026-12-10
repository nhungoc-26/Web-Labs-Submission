// Control chars (keep \n \t), zero-width, bidi overrides, BOM.
const INVISIBLE_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** Chat text is rendered as React text (auto-escaped); we still normalise & bound it server-side. */
export function cleanMessageText(input) {
  if (typeof input !== 'string') return '';
  return input
    .normalize('NFC')
    .replace(INVISIBLE_RE, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
