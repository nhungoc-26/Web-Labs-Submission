import path from 'node:path';
import ts from 'typescript';
import { lineOf, readTextSafe, walk } from '../fs.js';
import type { Finding } from './types.js';

const NATIVE_INTERACTIVE = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary', 'option', 'label', 'dialog', 'form']);
const POINTER_HANDLERS = ['onClick', 'onMouseDown', 'onMouseUp', 'onPointerDown', 'onKeyDown', 'onKeyUp', 'onKeyPress'];
const NAME_ATTRS = ['aria-label', 'aria-labelledby', 'title'];
const UNLABELLED_INPUT_EXEMPT = new Set(['hidden', 'submit', 'button', 'reset', 'image']);

type JsxEl = ts.JsxOpeningElement | ts.JsxSelfClosingElement;

function tagName(el: JsxEl): string {
  return el.tagName.getText();
}

function attr(el: JsxEl, name: string): ts.JsxAttribute | undefined {
  return el.attributes.properties.find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === name);
}

function attrValueText(a: ts.JsxAttribute | undefined): string | undefined {
  if (!a?.initializer) return a ? 'true' : undefined;
  if (ts.isStringLiteral(a.initializer)) return a.initializer.text;
  if (ts.isJsxExpression(a.initializer) && a.initializer.expression) return `{${a.initializer.expression.getText()}}`;
  return undefined;
}

const hasSpread = (el: JsxEl) => el.attributes.properties.some(ts.isJsxSpreadAttribute);

/** True if the element subtree contains something that yields an accessible name. */
function hasTextContent(node: ts.JsxElement): boolean {
  let found = false;
  const visit = (n: ts.Node) => {
    if (found) return;
    if (ts.isJsxText(n) && n.text.trim() !== '') found = true;
    else if (ts.isJsxExpression(n) && n.expression) found = true; // dynamic text – assume named
    else if ((ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) && tagName(n) === 'img' && attrValueText(attr(n, 'alt'))) found = true;
    else if (ts.isJsxSelfClosingElement(n) && attr(n, 'aria-hidden')) return;
    else if (ts.isJsxElement(n)) {
      if (attr(n.openingElement, 'aria-hidden')) return;
      n.children.forEach(visit); // children only – never the attributes (onClick={...} is not a name)
    } else if (ts.isJsxFragment(n)) n.children.forEach(visit);
  };
  node.children.forEach(visit);
  return found;
}

function auditTsx(rel: string, text: string): Finding[] {
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const findings: Finding[] = [];
  const labelFor = new Set<string>();
  const inputs: { el: JsxEl; insideLabel: boolean }[] = [];
  const at = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

  const visit = (node: ts.Node, insideLabel: boolean) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const el = ts.isJsxElement(node) ? node.openingElement : node;
      const name = tagName(el);
      const isIntrinsic = /^[a-z]/.test(name);

      if (name === 'center') {
        findings.push({ rule: 'obsolete-center', severity: 'moderate', file: rel, line: at(el), message: '<center> is obsolete HTML4 – use CSS layout', wcag: '1.3.1' });
      }

      if (isIntrinsic && !NATIVE_INTERACTIVE.has(name)) {
        const handler = POINTER_HANDLERS.find((h) => attr(el, h));
        if (handler) {
          const role = attrValueText(attr(el, 'role'));
          findings.push({
            rule: 'clickable-non-button',
            severity: role === 'button' ? 'moderate' : 'serious',
            file: rel,
            line: at(el),
            message:
              role === 'button'
                ? `<${name} role="button" ${handler}> – replace with a native <button> (keyboard + focus for free)`
                : `<${name} ${handler}> is not focusable or keyboard operable – use <button type="button">`,
            wcag: '2.1.1, 4.1.2',
          });
        }
      }

      if (name === 'button' && !hasSpread(el) && !NAME_ATTRS.some((a) => attr(el, a))) {
        if (!ts.isJsxElement(node) || !hasTextContent(node)) {
          findings.push({ rule: 'button-missing-name', severity: 'serious', file: rel, line: at(el), message: '<button> has no accessible name – add visible text or aria-label', wcag: '4.1.2' });
        }
      }

      if (name === 'label') {
        const f = attrValueText(attr(el, 'htmlFor'));
        if (f) labelFor.add(f);
      }
      if ((name === 'input' || name === 'textarea' || name === 'select') && !hasSpread(el)) inputs.push({ el, insideLabel });

      const nextInside = insideLabel || name === 'label';
      node.forEachChild((c) => visit(c, nextInside));
      return;
    }
    node.forEachChild((c) => visit(c, insideLabel));
  };
  visit(sf, false);

  for (const { el, insideLabel } of inputs) {
    const type = attrValueText(attr(el, 'type'));
    if (type && UNLABELLED_INPUT_EXEMPT.has(type)) continue;
    const id = attrValueText(attr(el, 'id'));
    const named = insideLabel || NAME_ATTRS.some((a) => attr(el, a)) || (id !== undefined && labelFor.has(id));
    if (!named) {
      findings.push({ rule: 'input-missing-label', severity: 'serious', file: rel, line: at(el), message: `<${tagName(el)}> is not associated with a <label htmlFor> or aria-label`, wcag: '1.3.1, 3.3.2' });
    }
  }
  return findings;
}

function auditHtml(rel: string, text: string): Finding[] {
  const findings: Finding[] = [];
  for (const m of text.matchAll(/<(div|span|li|img|td)\b[^>]*\bonclick\s*=/gi)) {
    findings.push({ rule: 'clickable-non-button', severity: 'serious', file: rel, line: lineOf(text, m.index), message: `<${m[1]} onclick> – use <button type="button">`, wcag: '2.1.1, 4.1.2' });
  }
  for (const m of text.matchAll(/<center\b/gi)) {
    findings.push({ rule: 'obsolete-center', severity: 'moderate', file: rel, line: lineOf(text, m.index), message: '<center> is obsolete HTML4', wcag: '1.3.1' });
  }
  for (const m of text.matchAll(/<button\b[^>]*>\s*(?:<(?:svg|i|span)\b[^>]*(?:\/>|>[\s\S]*?<\/(?:svg|i|span)>)\s*)*<\/button>/gi)) {
    if (!/aria-label|aria-labelledby|title=/i.test(m[0])) {
      findings.push({ rule: 'button-missing-name', severity: 'serious', file: rel, line: lineOf(text, m.index), message: 'Icon-only <button> without accessible name', wcag: '4.1.2' });
    }
  }
  return findings;
}

export async function auditWcagButtons(root: string, target: string, exclude: readonly string[] = []) {
  const findings: Finding[] = [];
  let scanned = 0;
  for await (const file of walk(target, { extensions: ['.tsx', '.jsx', '.html'], exclude }, root)) {
    const text = await readTextSafe(file);
    if (text === null) continue;
    scanned++;
    const rel = path.relative(root, file).split(path.sep).join('/');
    findings.push(...(file.endsWith('.html') ? auditHtml(rel, text) : auditTsx(rel, text)));
  }
  return { findings, scannedFiles: scanned };
}
