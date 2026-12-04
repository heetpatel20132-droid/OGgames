import http from 'node:http';
import { readFile, mkdir, rename, writeFile, stat } from 'node:fs/promises';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const origin = process.env.PUBLIC_ORIGIN || `http://localhost:${port}`;
const publicOrigin = new URL(origin);
if (publicOrigin.origin !== origin || !['http:', 'https:'].includes(publicOrigin.protocol)) throw new Error('PUBLIC_ORIGIN must be the exact site origin, without a trailing slash or path.');
if (process.env.NODE_ENV === 'production' && publicOrigin.protocol !== 'https:') throw new Error('Production requires an HTTPS PUBLIC_ORIGIN.');
const users = [1, 2].map(n => ({ name: process.env[`OWNER${n}_USERNAME`], password: process.env[`OWNER${n}_PASSWORD`] })).filter(u => u.name || u.password);
if (users.length !== 2 || users.some(u => !u.name || u.name.length > 100 || !u.password || u.password.length < 16 || u.password.length > 256) || users[0].name === users[1].name) throw new Error('Set two different OWNER1/OWNER2_USERNAME and PASSWORD values; each password must be at least 16 characters.');
const salt = randomBytes(32);
const accounts = users.map(u => ({ name: u.name, hash: scryptSync(u.password, salt, 32) }));
const dummyHash = scryptSync(randomBytes(32), salt, 32);
const sessions = new Map();
const attempts = new Map();
const dataDir = process.env.DATA_DIR || join(root, 'data');
const gamesFile = join(dataDir, 'games.json');
const coversDir = join(dataDir, 'covers');
await mkdir(coversDir, { recursive: true });
let games;
try { games = JSON.parse(await readFile(gamesFile, 'utf8')); if (!Array.isArray(games)) throw new Error('Invalid games file'); }
catch (e) { if (e.code !== 'ENOENT') throw e; games = []; }
let writeQueue = Promise.resolve();
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']], ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/owner.js', ['owner.js', 'text/javascript; charset=utf-8']], ['/api-client.js', ['api-client.js', 'text/javascript; charset=utf-8']],
  ['/modern.css', ['modern.css', 'text/css; charset=utf-8']], ['/gaming.css', ['gaming.css', 'text/css; charset=utf-8']],
  ['/intro.mp4', ['intro.mp4', 'video/mp4']], ['/loading.mp4', ['loading.mp4', 'video/mp4']], ['/og-logo.png', ['og-logo.png', 'image/png']], ['/verity-art.jpg', ['verity-art.jpg', 'image/jpeg']], ['/verity-evil.png', ['verity-evil.png', 'image/png']],
  ['/game.js', ['game.js', 'text/javascript; charset=utf-8']], ['/verity.css', ['verity.css', 'text/css; charset=utf-8']]
]);
function send(res, status, value) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(value)); }
function session(req) {
  const token = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('og_session='))?.slice(11);
  const item = token && sessions.get(token);
  if (!item || item.expires < Date.now()) { if (token) sessions.delete(token); return null; }
  return item;
}
function checkOrigin(req) { return req.headers.origin === origin && (req.headers['content-type'] || '').startsWith('application/json'); }
async function body(req, limit = 20000) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (Buffer.byteLength(text) > limit) throw new Error('Too large'); }
  return JSON.parse(text || '{}');
}
const coverPattern = /^[a-f0-9]{48}\.(png|jpg|webp)$/;
function imageFormat(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))) return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.length >= 12 && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') return 'webp';
  return null;
}
function safeUrl(value) { try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && u.href.length <= 2048 ? u.href : null; } catch { return null; } }
function validGame(v) { return v && typeof v.title === 'string' && v.title.trim().length > 0 && v.title.length <= 100 && typeof v.description === 'string' && v.description.trim().length > 0 && v.description.length <= 500 && typeof v.url === 'string' && safeUrl(v.url); }
async function saveGames(next) {
  const temp = `${gamesFile}.${randomBytes(8).toString('hex')}.tmp`;
  await writeFile(temp, JSON.stringify(next, null, 2), { mode: 0o600 });
  await rename(temp, gamesFile);
  games = next;
}
http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  try {
    const path = new URL(req.url, origin).pathname;
    if (req.method === 'GET' && files.has(path)) {
      const [name, type] = files.get(path); const bytes = await readFile(join(root, 'public', name));
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }); return res.end(bytes);
    }
    if (req.method === 'GET' && path.startsWith('/covers/')) {
      const name = path.slice('/covers/'.length);
      if (!coverPattern.test(name)) return send(res, 404, { error: 'Not found.' });
      try {
        const bytes = await readFile(join(coversDir, name));
        const ext = name.split('.').pop();
        res.writeHead(200, { 'Content-Type': ext === 'jpg' ? 'image/jpeg' : `image/${ext}`, 'Cache-Control': 'public, max-age=31536000, immutable' });
        return res.end(bytes);
      } catch (error) { if (error.code === 'ENOENT') return send(res, 404, { error: 'Not found.' }); throw error; }
    }
    if (req.method === 'GET' && path === '/api/games') return send(res, 200, games);
    if (req.method === 'GET' && path === '/api/session') return send(res, 200, { signedIn: !!session(req) });
    if (req.method !== 'POST' || !checkOrigin(req)) return send(res, 403, { error: 'Request not allowed.' });
    if (path === '/api/login') {
      const ip = req.socket.remoteAddress || 'unknown'; const now = Date.now();
      const recent = (attempts.get(ip) || []).filter(t => now - t < 15 * 60 * 1000);
      if (recent.length >= 10) return send(res, 429, { error: 'Too many attempts. Please wait 15 minutes.' });
      recent.push(now); attempts.set(ip, recent);
      const data = await body(req);
      if (typeof data.username !== 'string' || typeof data.password !== 'string' || data.username.length > 100 || data.password.length > 256) return send(res, 400, { error: 'Enter your username and password.' });
      const account = accounts.find(u => u.name === data.username);
      const guess = scryptSync(data.password, salt, 32);
      if (!timingSafeEqual(guess, account?.hash || dummyHash)) return send(res, 401, { error: 'Username or password is incorrect.' });
      attempts.delete(ip);
      const token = randomBytes(32).toString('hex'); sessions.set(token, { expires: now + 12 * 60 * 60 * 1000 });
      res.setHeader('Set-Cookie', `og_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${publicOrigin.protocol === 'https:' ? '; Secure' : ''}`);
      return send(res, 200, { signedIn: true });
    }
    const current = session(req); if (!current) return send(res, 401, { error: 'Please sign in first.' });
    if (path === '/api/logout') {
      const token = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('og_session='))?.slice(11);
      if (token) sessions.delete(token);
      res.setHeader('Set-Cookie', `og_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${publicOrigin.protocol === 'https:' ? '; Secure' : ''}`);
      return send(res, 200, { signedIn: false });
    }
    if (path === '/api/cover') {
      const data = await body(req, 7 * 1024 * 1024 + 1024);
      if (typeof data.image !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(data.image)) return send(res, 400, { error: 'Choose a JPG, PNG, or WebP image.' });
      const bytes = Buffer.from(data.image, 'base64');
      const format = imageFormat(bytes);
      if (!format || bytes.length > 5 * 1024 * 1024) return send(res, 400, { error: 'Choose a JPG, PNG, or WebP image up to 5 MB.' });
      const name = `${randomBytes(24).toString('hex')}.${format}`;
      await writeFile(join(coversDir, name), bytes, { mode: 0o600, flag: 'wx' });
      return send(res, 200, { cid: name });
    }
    if (path === '/api/save' || path === '/api/delete') {
      const data = await body(req); const key = data.key;
      if (typeof key !== 'string' || !/^games\/[a-z0-9-]{1,80}$/.test(key)) return send(res, 400, { error: 'Invalid game key.' });
      if (path === '/api/save' && !validGame(data.value)) return send(res, 400, { error: 'Please provide a valid link, title, and description.' });
      const coverCid = path === '/api/save' ? data.value.coverCid : undefined;
      if (coverCid !== undefined) {
        if (typeof coverCid !== 'string' || !coverPattern.test(coverCid)) return send(res, 400, { error: 'Invalid cover image.' });
        try { if (!(await stat(join(coversDir, coverCid))).isFile()) return send(res, 400, { error: 'Cover image not found.' }); }
        catch (error) { if (error.code === 'ENOENT') return send(res, 400, { error: 'Cover image not found.' }); throw error; }
      }
      const task = writeQueue.then(async () => {
        const next = games.filter(item => item.key !== key);
        if (path === '/api/save') next.push({ key, value: { title: data.value.title.trim(), url: safeUrl(data.value.url), description: data.value.description.trim(), ...(coverCid ? { coverCid } : {}) } });
        await saveGames(next);
      });
      writeQueue = task.catch(() => {}); await task;
      return send(res, 200, { ok: true });
    }
    if (path === '/api/describe') {
      const data = await body(req); const url = typeof data.url === 'string' && safeUrl(data.url);
      if (!url) return send(res, 400, { error: 'Enter a valid game link.' });
      if (!process.env.OPENAI_API_KEY) return send(res, 503, { error: 'AI is not set up yet. You can write the description yourself.' });
      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST', signal: AbortSignal.timeout(45000), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1', tools: [{ type: 'web_search_preview' }], input: `Find information about this public game URL and write one short, family-friendly, plain-text description for an arcade listing. Do not invent details. If you cannot find reliable information, say so. Game URL: ${url}` })
      });
      if (!response.ok) return send(res, 502, { error: 'Could not write a description. You can write one yourself.' });
      const result = await response.json();
      const text = (result.output || []).flatMap(x => x.content || []).filter(x => x.type === 'output_text').map(x => x.text).join('\n').trim().slice(0, 500);
      return text ? send(res, 200, { description: text }) : send(res, 502, { error: 'No description returned. You can write one yourself.' });
    }
    return send(res, 404, { error: 'Not found.' });
  } catch (error) { console.error('Request failed:', error.message); if (!res.headersSent) send(res, 500, { error: 'Something went wrong. Please try again.' }); else res.end(); }
}).listen(port, '0.0.0.0', () => console.log(`OGgames is running on port ${port}`));
