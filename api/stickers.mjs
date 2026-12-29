/* The visitors' stickers, shared by everyone. This runs on Vercel, not in the browser.

   GET  /api/stickers   gives back the newest stickers
   POST /api/stickers   adds one

   They are kept in a small Redis database. Vercel fills in its address and password by itself
   (Settings > Environment Variables) once the database is connected to the project, so never
   write them in here. Until then the site still works: visitors only see their own sticker. */
import { createHmac, randomUUID } from 'node:crypto';

const LIST = 'stickers';
const SHOW = 9;        /* how many the footer shows (MAX_STICKERS in script.js) */
const KEEP = 500;      /* how many to remember */
const PER_HOUR = 10;   /* the most one internet connection can add in an hour */

/* the same limits as the sticker maker (script.js, section 5) */
const COLORS = ['green', 'orange', 'blue', 'dark brown', 'taupe', 'light gray'];
const TEXTURES = ['none', 'dots', 'stripes', 'crosshatch', 'speckles'];
const RANGES = { radius: [0, 11], ratio: [10, 54], count: [3, 14], place: [0, SHOW - 1] };

const env = process.env;
const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...commands) {
  const answer = await fetch(`${url}/multi-exec`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(commands),
  });
  if (!answer.ok) throw new Error(`Database answered ${answer.status}`);
  return (await answer.json()).map((r) => { if (r.error) throw new Error(r.error); return r.result; });
}
const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

/* Only whole numbers and known names get through, so nobody can save anything else */
function check(d) {
  if (!d || !COLORS.includes(d.color) || !TEXTURES.includes(d.texture)) return null;
  const sticker = { color: d.color, texture: d.texture };
  for (const [name, [min, max]] of Object.entries(RANGES)) {
    if (!Number.isInteger(d[name]) || d[name] < min || d[name] > max) return null;
    sticker[name] = d[name];
  }
  return sticker;
}

export async function GET() {
  if (!url || !token) return reply({ ready: false, stickers: [] });
  try {
    const [list] = await redis(['LRANGE', LIST, 0, SHOW - 1]);
    return reply({ ready: true, stickers: list.map((s) => JSON.parse(s)) });
  } catch (e) {
    console.error(e);
    return reply({ ready: false, stickers: [] });
  }
}

export async function POST(request) {
  if (!url || !token) return reply({ error: 'No database yet' }, 503);
  let sticker = null;
  try { sticker = check(JSON.parse((await request.text()).slice(0, 1000))); } catch (e) {}
  if (!sticker) return reply({ error: 'Not a sticker' }, 400);
  try {
    /* count per connection, under a scrambled name that disappears after an hour */
    const from = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    const who = `limit:${createHmac('sha256', token).update(from).digest('hex').slice(0, 24)}`;
    const [, made] = await redis(['SET', who, 0, 'EX', 3600, 'NX'], ['INCR', who]);
    if (made > PER_HOUR) return reply({ error: 'Too many stickers for now' }, 429);
    const saved = { ...sticker, id: randomUUID(), at: Date.now() };
    await redis(['LPUSH', LIST, JSON.stringify(saved)], ['LTRIM', LIST, 0, KEEP - 1]);
    return reply(saved, 201);
  } catch (e) {
    console.error(e);
    return reply({ error: 'Could not save' }, 502);
  }
}
