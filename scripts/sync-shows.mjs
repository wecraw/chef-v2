#!/usr/bin/env node
/**
 * Applies show listings found on Instagram to the Firestore `shows` collection.
 *
 * Usage:  node scripts/sync-shows.mjs <candidates.json> [--dry-run]
 *
 * candidates.json is an array of:
 *   { name, date: "YYYY-MM-DD", ticketUrl?, ticketsAvailable?, atDoor?, igPostUrl?, price? }
 *
 * `price` (USD; a number or text like "$15") is fill-only: it's written when
 * the script creates a show, or added to a show it manages that has no price
 * yet. It never overwrites a price that's already set.
 *
 * Policy: add + update, never delete.
 *   - Past dates are ignored.
 *   - Shows are matched by date (one show per date).
 *   - A new date creates a show tagged `source: "instagram"`.
 *   - An existing show is updated only if this script created it AND nobody has
 *     edited it since (its fields still match the `igSynced` snapshot the script
 *     stored on its last write). Hand-entered or hand-edited shows are never touched.
 *   - Empty incoming values never blank out existing ones.
 *
 * Auth: uses the local gcloud Application Default Credentials, so it runs with
 * the signed-in Google account's IAM access (Firestore rules don't apply).
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const PROJECT = 'chef-band-site';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const FIELDS = ['name', 'date', 'ticketUrl', 'ticketsAvailable', 'atDoor'];

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const file = args.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Usage: node scripts/sync-shows.mjs <candidates.json> [--dry-run]');
  process.exit(2);
}

const token = execFileSync('gcloud', ['auth', 'application-default', 'print-access-token'], {
  encoding: 'utf8',
}).trim();
const headers = {
  Authorization: `Bearer ${token}`,
  'x-goog-user-project': PROJECT,
  'Content-Type': 'application/json',
};

// ---- Firestore value encoding ------------------------------------------------
const enc = (v) => {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v && typeof v === 'object') {
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
  }
  return { stringValue: String(v ?? '') };
};
const dec = (f) => {
  if (!f) return undefined;
  if ('nullValue' in f) return null;
  if ('booleanValue' in f) return f.booleanValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return f.doubleValue;
  if ('stringValue' in f) return f.stringValue;
  if ('timestampValue' in f) return f.timestampValue;
  if ('mapValue' in f) return Object.fromEntries(Object.entries(f.mapValue.fields ?? {}).map(([k, x]) => [k, dec(x)]));
  return undefined;
};

async function api(method, url, body) {
  const res = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${await res.text()}`);
  return res.json();
}

// ---- Helpers -----------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const normalizeUrl = (url) => {
  const t = (url || '').trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
};

/**
 * "$15", "15.00", 15 -> 15; "$10-$15" -> 10 (the first price); "Free" -> 0;
 * anything without a price -> null.
 */
const parsePrice = (p) => {
  if (typeof p === 'number') return Number.isFinite(p) && p >= 0 ? Math.round(p * 100) / 100 : null;
  const text = String(p ?? '');
  if (/\bfree\b/i.test(text)) return 0;
  const m = text.match(/\d+(?:\.\d{1,2})?/);
  return m ? Number(m[0]) : null;
};

function clean(c) {
  const ticketUrl = normalizeUrl(c.ticketUrl);
  const atDoor = !!c.atDoor;
  return {
    name: String(c.name || '').trim(),
    date: String(c.date || '').trim(),
    ticketUrl,
    ticketsAvailable: c.ticketsAvailable ?? (!!ticketUrl && !atDoor),
    atDoor,
    igPostUrl: c.igPostUrl || '',
    price: parsePrice(c.price),
  };
}

const pick = (o) => Object.fromEntries(FIELDS.map((k) => [k, o[k] ?? (k === 'ticketUrl' || k === 'name' ? '' : false)]));
const same = (a, b) => FIELDS.every((k) => (a[k] ?? '') === (b[k] ?? '') || (!a[k] && !b[k]));

// ---- Main --------------------------------------------------------------------
const candidates = JSON.parse(readFileSync(file, 'utf8')).map(clean);

const listing = await api('GET', `${BASE}/shows?pageSize=300`);
const existing = (listing.documents ?? []).map((d) => ({
  path: d.name,
  id: d.name.split('/').pop(),
  data: Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, dec(v)])),
}));
const byDate = new Map(existing.map((e) => [e.data.date, e]));

const log = { added: [], updated: [], unchanged: [], skipped: [] };
const seen = new Set();

for (const c of candidates) {
  const label = `${c.date} ${c.name}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date) || !c.name) {
    log.skipped.push(`${label} (missing/invalid name or date)`);
    continue;
  }
  if (c.date < today) {
    log.skipped.push(`${label} (in the past)`);
    continue;
  }
  if (seen.has(c.date)) {
    log.skipped.push(`${label} (duplicate date in this run)`);
    continue;
  }
  seen.add(c.date);

  const match = byDate.get(c.date);

  if (!match) {
    const data = pick(c);
    const fields = {
      ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, enc(v)])),
      source: enc('instagram'),
      igPostUrl: enc(c.igPostUrl),
      igSynced: enc(data),
      createdAt: { timestampValue: new Date().toISOString() },
      ...(c.price !== null ? { price: enc(c.price) } : {}),
    };
    if (!dryRun) await api('POST', `${BASE}/shows`, { fields });
    log.added.push(c.price !== null ? `${label} (price $${c.price})` : label);
    continue;
  }

  const cur = match.data;
  if (cur.source !== 'instagram') {
    log.skipped.push(`${label} (date already has a hand-entered show: "${cur.name}")`);
    continue;
  }
  if (cur.igSynced && !same(pick(cur), cur.igSynced)) {
    log.skipped.push(`${label} (show was edited by hand since last sync)`);
    continue;
  }

  // Merge: incoming non-empty values win; empty ones keep what's there.
  const next = pick(cur);
  if (c.name) next.name = c.name;
  if (c.ticketUrl) next.ticketUrl = c.ticketUrl;
  if (c.atDoor) next.atDoor = true;
  if (c.ticketUrl || c.atDoor) next.ticketsAvailable = c.ticketsAvailable;

  // Price is fill-only: add it when the show has none, never replace one.
  const fillPrice = c.price !== null && (cur.price === undefined || cur.price === null || cur.price === '');

  if (same(next, pick(cur)) && !fillPrice) {
    log.unchanged.push(label);
    continue;
  }

  const fields = {
    ...Object.fromEntries(Object.entries(next).map(([k, v]) => [k, enc(v)])),
    igSynced: enc(next),
    ...(c.igPostUrl ? { igPostUrl: enc(c.igPostUrl) } : {}),
    ...(fillPrice ? { price: enc(c.price) } : {}),
  };
  const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join('&');
  if (!dryRun) await api('PATCH', `https://firestore.googleapis.com/v1/${match.path}?${mask}`, { fields });
  const diff = [
    ...FIELDS.filter((k) => (cur[k] ?? '') !== (next[k] ?? '')),
    ...(fillPrice ? [`price $${c.price}`] : []),
  ].join(', ');
  log.updated.push(`${label} (${diff})`);
}

console.log(`${dryRun ? '[DRY RUN] ' : ''}Show sync ${today}`);
for (const [k, items] of Object.entries(log)) {
  console.log(`${k}: ${items.length}`);
  for (const i of items) console.log(`  - ${i}`);
}
