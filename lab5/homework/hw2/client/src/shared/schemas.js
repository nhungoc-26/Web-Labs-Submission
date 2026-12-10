/**
 * Zod schemas for the 3 WebMCP tools — shared by client (tool inputSchema +
 * validation) and server (defence in depth). `.strict()` rejects unknown keys
 * so an agent cannot smuggle extra fields.
 * SINGLE SOURCE OF TRUTH: server/src/shared/ (copied to client by sync-shared).
 */
import { z } from 'zod';
import { detectInjection, sanitizeText } from './sanitize.js';

export const PLAYER = z.enum(['Himass', 'TanVuu']);
export const OBJECT_ID = z.string().regex(/^[a-f0-9]{24}$/i, 'must be a 24-char hex ObjectId');

export const queryEvidenceTelemetryInput = z
  .object({
    reelId: OBJECT_ID.optional().describe('Specific clip id. Omit to aggregate by player.'),
    player: PLAYER.optional().describe('Player tag to aggregate when reelId is omitted.')
  })
  .strict()
  .refine(v => v.reelId || v.player, { message: 'Provide reelId or player' });

export const compareBanTimelineInput = z
  .object({
    player: PLAYER.describe('Player whose clips are compared against the official timeline.'),
    reelId: OBJECT_ID.optional().describe('Restrict to one clip.')
  })
  .strict();

/** Free-text fields: sanitised, length-bounded, and rejected if they look like prompt injection. */
const safeText = (min, max) =>
  z
    .string()
    .transform(s => sanitizeText(s, { maxLength: max }))
    .pipe(z.string().min(min).max(max))
    .refine(s => detectInjection(s).length === 0, {
      message: 'Text contains instruction-like content and was rejected'
    });

export const draftCommunityAppealInput = z
  .object({
    player: PLAYER.describe('Player the appeal is about.'),
    reelIds: z.array(OBJECT_ID).min(1).max(6).describe('Evidence clip ids to cite (1–6).'),
    tone: z.enum(['formal', 'concise']).default('formal').describe('Writing tone.'),
    language: z.enum(['vi', 'en']).default('vi').describe('Draft language.'),
    authorAlias: safeText(2, 40).describe('Public display alias of the signer (no real names needed).'),
    statement: safeText(20, 1200).describe('The community statement, in the signer’s own words.')
  })
  .strict();

/** JSON Schema for WebMCP `inputSchema` (zod v4 native converter). */
export function toInputSchema(schema) {
  const json = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  delete json.$schema;
  return json;
}
