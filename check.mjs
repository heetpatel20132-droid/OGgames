import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const dir = await mkdtemp(join(tmpdir(), 'og-test-'));
const base = 'http://localhost:38927';
const env = { ...process.env, PORT: '38927', PUBLIC_ORIGIN: base, DATA_DIR: dir, NODE_ENV: 'test', OWNER1_USERNAME: 'first', OWNER1_PASSWORD: 'test-password-first-long', OWNER2_USERNAME: 'second', OWNER2_PASSWORD: 'test-password-second-long', OPENAI_API_KEY: '' };
let child;
async function start() {
  child = spawn(process.execPath, ['server.mjs'], { cwd: new URL('.', import.meta.url), env, stdio: ['ignore', 'pipe', 'pipe'] });
  let error = ''; child.stderr.on('data', x => error += x);
  for (let i=0; i<100; i++) { if (child.exitCode !== null) throw new Error(error); try { if ((await fetch(base+'/api/session')).ok) return; } catch {} await new Promise(r=>setTimeout(r,50)); }
  throw new Error('Server did not start: ' + error);
}
async function stop() { if (!child || child.exitCode !== null) return; child.kill(); await new Promise(r => child.once('exit', r)); }
async function post(path, value, cookie = '', origin = base) { return fetch(base+path, {method:'POST', headers:{'Content-Type':'application/json', Origin:origin, ...(cookie?{Cookie:cookie}:{})}, body:JSON.stringify(value)}); }
try {
  await start();
  assert.equal((await fetch(base+'/')).status, 200);
  assert.equal((await fetch(base+'/owner.js')).status, 200);
  for (const f of ['/game.js', '/loading.mp4', '/og-logo.png', '/verity.css', '/verity-evil.png', '/verity-art.jpg']) assert.equal((await fetch(base+f)).status, 200, f);
  assert.equal((await post('/api/save', {key:'games/demo', value:{title:'Demo', url:'https://example.com/game', description:'Fun'}})).status, 401);
  assert.equal((await post('/api/cover', {image:'AA=='})).status, 401);
  assert.equal((await post('/api/login', {username:'first',password:'incorrect'})).status, 401);
  const login = await post('/api/login', {username:'first',password:'test-password-first-long'});
  assert.equal(login.status, 200); const cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/api/save', {key:'games/demo',value:{title:'Demo',url:'https://example.com/game',description:'Fun'}}, cookie, 'https://attacker.example')).status, 403);
  assert.equal((await post('/api/save', {key:'games/demo',value:{title:'Demo',url:'javascript:alert(1)',description:'Fun'}}, cookie)).status, 400);
  assert.equal((await post('/api/cover', {image:'AA=='}, cookie)).status, 400);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
  const coverRes = await post('/api/cover', {image:png}, cookie); assert.equal(coverRes.status, 200); const { cid } = await coverRes.json();
  assert.equal((await fetch(`${base}/covers/${cid}`)).status, 200);
  assert.equal((await post('/api/save', {key:'games/demo',value:{title:'Demo',url:'https://example.com/game',description:'Fun',coverCid:'../../bad'}}, cookie)).status, 400);
  assert.equal((await post('/api/save', {key:'games/demo',value:{title:'Demo',url:'https://example.com/game',description:'Fun',coverCid:cid}}, cookie)).status, 200);
  assert.equal((await post('/api/save', {key:'games/demo',value:{title:'Demo',url:'https://example.com/game',description:'Updated',coverCid:cid}}, cookie)).status, 200);
  assert.equal((await post('/api/describe', {url:'https://example.com/game'}, cookie)).status, 503);
  await stop(); await start();
  const reopened = (await (await fetch(base+'/api/games')).json())[0].value;
  assert.equal(reopened.description, 'Updated'); assert.equal(reopened.coverCid, cid); assert.equal((await fetch(`${base}/covers/${cid}`)).status, 200);
  assert.equal((await post('/api/delete', {key:'games/demo'}, cookie)).status, 401);
  const second = await post('/api/login', {username:'second',password:'test-password-second-long'});
  assert.equal(second.status, 200); const cookie2 = second.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/api/delete', {key:'games/demo'}, cookie2)).status, 200);
  assert.equal((await (await fetch(base+'/api/games')).json()).length, 0);
  console.log('Standalone: login, access protection, covers, create, edit, restart, second account and delete passed.');
} finally { await stop(); await rm(dir,{recursive:true,force:true}); }
