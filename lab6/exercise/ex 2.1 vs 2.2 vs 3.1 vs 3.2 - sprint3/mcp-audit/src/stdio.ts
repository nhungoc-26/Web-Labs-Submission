#!/usr/bin/env -S npx tsx
// stdio transport: stdout carries ONLY JSON-RPC frames. Every diagnostic goes to stderr.
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { AUDIT_ROOT, buildServer } from './server.js';

serveStdio(() => buildServer());
console.error(`[lab6-webdev-audit] stdio server ready (root: ${AUDIT_ROOT})`);
