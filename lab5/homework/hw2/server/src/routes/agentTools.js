import crypto from 'node:crypto';
import { Router } from 'express';
import { Reel } from '../models/Reel.js';
import { AppealDraft } from '../models/AppealDraft.js';
import { HttpError } from '../services/endorse.js';
import { telemetryReport, compareWithTimeline } from '../services/analysis.js';
import {
  queryEvidenceTelemetryInput,
  compareBanTimelineInput,
  draftCommunityAppealInput
} from '../shared/schemas.js';
import { composeAppeal } from '../shared/appeal.js';

export const agentToolsRouter = Router();

function parse(schema, data) {
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new HttpError(422, 'VALIDATION_FAILED', 'Input failed schema validation', {
      issues: r.error.issues.map(i => ({ path: i.path.join('.'), message: i.message }))
    });
  }
  return r.data;
}

async function loadReels({ reelId, player }) {
  const q = reelId ? { _id: reelId } : { player };
  if (reelId && player) q.player = player;
  const reels = await Reel.find(q).sort({ recordedAt: 1 }).lean();
  if (!reels.length) throw new HttpError(404, 'NOT_FOUND', 'No matching clips');
  return reels;
}

// ── read-only ────────────────────────────────────────────────────────────
agentToolsRouter.get('/telemetry', async (req, res) => {
  const input = parse(queryEvidenceTelemetryInput, { ...req.query });
  res.json({ data: telemetryReport(await loadReels(input)) });
});

agentToolsRouter.get('/ban-timeline/compare', async (req, res) => {
  const input = parse(compareBanTimelineInput, { ...req.query });
  res.json({ data: compareWithTimeline(await loadReels(input)) });
});

// ── mutating: two-step preview → commit, bound by an HMAC preview token ──
const SECRET = () => process.env.PREVIEW_TOKEN_SECRET || 'dev-only-preview-secret';
const TOKEN_TTL_MS = 10 * 60_000;

function sign(body, exp) {
  const digest = crypto.createHash('sha256').update(body).digest('hex');
  const mac = crypto.createHmac('sha256', SECRET()).update(`${digest}.${exp}`).digest('hex');
  return `${exp}.${mac}`;
}
function verify(token, body) {
  const [expStr, mac] = String(token || '').split('.');
  const exp = Number(expStr);
  if (!exp || !mac || Date.now() > exp) return false;
  const expected = sign(body, exp).split('.')[1];
  return mac.length === expected.length && crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected));
}

async function buildBody(input) {
  const clips = await Reel.find({ _id: { $in: input.reelIds }, player: input.player }, { title: 1, stage: 1 }).lean();
  if (clips.length !== input.reelIds.length) {
    throw new HttpError(422, 'VALIDATION_FAILED', 'Every reelId must exist and belong to the selected player');
  }
  return composeAppeal(input, clips);
}

/** Step 1 (no side effects): returns the exact text that would be stored. */
agentToolsRouter.post('/appeals/preview', async (req, res) => {
  const input = parse(draftCommunityAppealInput, req.body?.input);
  const body = await buildBody(input);
  res.json({ data: { input, body, previewToken: sign(body, Date.now() + TOKEN_TTL_MS) } });
});

/** Step 2: commit only if the user approved the same text that was previewed. */
agentToolsRouter.post('/appeals/drafts', async (req, res) => {
  const input = parse(draftCommunityAppealInput, req.body?.input);
  const { previewToken, origin, consent } = req.body ?? {};
  if (!['agent', 'human'].includes(origin)) throw new HttpError(400, 'BAD_ORIGIN', 'origin must be agent|human');
  if (!consent?.approved || !['requestUserInteraction', 'ui-dialog'].includes(consent.method)) {
    throw new HttpError(403, 'CONSENT_REQUIRED', 'Explicit user consent is required for write actions');
  }
  const body = await buildBody(input);
  if (!verify(previewToken, body)) {
    throw new HttpError(409, 'PREVIEW_MISMATCH', 'Draft differs from the previewed text or the preview expired');
  }
  const doc = await AppealDraft.create({
    ...input,
    body,
    origin,
    consent: { method: consent.method, at: new Date() }
  });
  res.status(201).json({ data: { id: String(doc._id), body: doc.body, status: doc.status } });
});

export const __test = { sign, verify };
