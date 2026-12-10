import {
  queryEvidenceTelemetryInput,
  compareBanTimelineInput,
  draftCommunityAppealInput,
  toInputSchema
} from '../shared/schemas.js';
import { api } from '../lib/api.js';

/** WebMCP result helpers ({ content: [...] }, MCP-style). */
const ok = data => ({ content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data });
const fail = (code, message, extra = {}) => ({
  isError: true,
  content: [{ type: 'text', text: JSON.stringify({ error: code, message, ...extra }) }]
});

function validate(schema, input) {
  const r = schema.safeParse(input ?? {});
  if (r.success) return { data: r.data };
  return {
    error: fail('INVALID_INPUT', 'Input failed schema validation', {
      issues: r.error.issues.map(i => ({ path: i.path.join('.'), message: i.message }))
    })
  };
}

/**
 * Builds the three tools. The same objects serve the browser agent (via
 * navigator.modelContext) and the human chat copilot, so behaviour is identical.
 *
 * @param {{ requestConsent: (preview) => Promise<boolean>, onActivity?: (evt) => void }} deps
 */
export function createTools({ requestConsent, onActivity = () => {} }) {
  const log = (tool, phase, detail) => onActivity({ tool, phase, detail, at: Date.now() });

  return [
    {
      name: 'queryEvidenceTelemetry',
      title: 'Query evidence telemetry',
      description:
        'Returns fps stability, vertical weapon recoil and audio/video desync statistics for one clip (reelId) or all clips of a player. Values are synthetic demo telemetry.',
      inputSchema: toInputSchema(queryEvidenceTelemetryInput),
      annotations: { readOnlyHint: true },
      async execute(input) {
        const v = validate(queryEvidenceTelemetryInput, input);
        if (v.error) return log('queryEvidenceTelemetry', 'rejected', 'invalid input'), v.error;
        log('queryEvidenceTelemetry', 'run', v.data);
        try {
          return ok(await api.telemetry(v.data));
        } catch (e) {
          return fail('REQUEST_FAILED', e.message);
        }
      }
    },
    {
      name: 'compareBanTimeline',
      title: 'Compare ban timeline',
      description:
        'Compares the official sanction timeline (announcement dates from news reporting, PUBG Asia Stars 2026) against the 60fps handcam POV clip timestamps for a player.',
      inputSchema: toInputSchema(compareBanTimelineInput),
      annotations: { readOnlyHint: true },
      async execute(input) {
        const v = validate(compareBanTimelineInput, input);
        if (v.error) return log('compareBanTimeline', 'rejected', 'invalid input'), v.error;
        log('compareBanTimeline', 'run', v.data);
        try {
          return ok(await api.compareTimeline(v.data));
        } catch (e) {
          return fail('REQUEST_FAILED', e.message);
        }
      }
    },
    {
      name: 'draftCommunityAppeal',
      title: 'Draft community appeal',
      description:
        'Creates a community appeal draft citing evidence clips. MUTATING: the user must approve the exact text in a consent dialog before anything is saved. Free-text fields containing instructions are rejected.',
      inputSchema: toInputSchema(draftCommunityAppealInput),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, untrustedContentHint: true },
      /**
       * @param {object} input
       * @param {{ requestUserInteraction: (cb: () => Promise<any>) => Promise<any> }} client
       */
      async execute(input, client) {
        // 1. Strict schema + sanitisation BEFORE anything else.
        const v = validate(draftCommunityAppealInput, input);
        if (v.error) return log('draftCommunityAppeal', 'rejected', 'invalid input'), v.error;

        // 2. Zero silent mutations: no consent channel → refuse.
        if (typeof client?.requestUserInteraction !== 'function') {
          log('draftCommunityAppeal', 'rejected', 'no consent channel');
          return fail('CONSENT_UNAVAILABLE', 'This tool requires client.requestUserInteraction()');
        }

        // 3. Side-effect-free preview → exact text the user will approve.
        let preview;
        try {
          preview = await api.previewAppeal(v.data);
        } catch (e) {
          return fail('PREVIEW_FAILED', e.message, { issues: e.body?.issues });
        }

        // 4. Human-in-the-loop consent gate.
        log('draftCommunityAppeal', 'awaiting-consent', { player: v.data.player });
        const approved = await client.requestUserInteraction(() => requestConsent(preview));
        if (approved !== true) {
          log('draftCommunityAppeal', 'declined');
          return fail('USER_DECLINED', 'The user declined. Nothing was saved.');
        }

        // 5. Commit — server re-validates and checks the preview token.
        try {
          const saved = await api.commitAppeal({
            input: preview.input,
            previewToken: preview.previewToken,
            origin: client.origin ?? 'agent',
            consent: { approved: true, method: client.consentMethod ?? 'requestUserInteraction' }
          });
          log('draftCommunityAppeal', 'committed', { id: saved.id });
          return ok({ saved: true, id: saved.id, status: saved.status });
        } catch (e) {
          return fail('COMMIT_FAILED', e.message);
        }
      }
    }
  ];
}

/** Consent client used by the human chat copilot (UI dialog, origin=human). */
export const humanClient = {
  origin: 'human',
  consentMethod: 'ui-dialog',
  requestUserInteraction: cb => cb()
};
