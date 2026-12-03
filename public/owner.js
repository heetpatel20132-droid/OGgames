import { client as maypop } from '/api-client.js';

const $ = (id) => document.getElementById(id);
const dialog = $('ownerDialog');
const form = $('gameForm');
const urlField = $('gameUrl');
const titleField = $('gameTitle');
const descriptionField = $('gameDescription');
const coverField = $('gameCover');
const message = $('ownerMessage');
let entries = [];
let editingKey = null;
let currentCover = null;
let selectedCover = null;
let previewUrl = null;
let canManage = false;
function setCoverPreview(url) { $('coverPreview').hidden = !url; if (url) $('coverImage').src = url; else $('coverImage').removeAttribute('src'); }
function clearPreviewUrl() { if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = null; }
coverField.addEventListener('change', () => {
  clearPreviewUrl(); const file = coverField.files?.[0];
  if (!file) { selectedCover = null; if (currentCover) maypop.drive.imageUrl(currentCover).then(setCoverPreview).catch(() => setCoverPreview(null)); else setCoverPreview(null); return; }
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    coverField.value = ''; selectedCover = null; message.textContent = 'Choose a JPG, PNG, or WebP image under 5 MB.';
    if (currentCover) maypop.drive.imageUrl(currentCover).then(setCoverPreview).catch(() => setCoverPreview(null)); else setCoverPreview(null); return;
  }
  selectedCover = file; previewUrl = URL.createObjectURL(file); setCoverPreview(previewUrl); message.textContent = '';
});
$('removeCover').addEventListener('click', () => { clearPreviewUrl(); currentCover = null; selectedCover = null; coverField.value = ''; setCoverPreview(null); });

function validUrl(value) {
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function safeGame(value) {
  if (!value || typeof value !== 'object' || typeof value.title !== 'string' || typeof value.description !== 'string' || typeof value.url !== 'string') return null;
  const url = validUrl(value.url);
  return url ? { title: value.title, description: value.description, url, coverCid: typeof value.coverCid === 'string' ? value.coverCid : null } : null;
}
function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function resetForm() {
  form.reset(); editingKey = null; currentCover = null; selectedCover = null; clearPreviewUrl(); setCoverPreview(null);
  $('formTitle').textContent = 'Add a game';
  $('saveGame').textContent = 'Add to arcade ↗';
  $('cancelEdit').hidden = true;
}
function renderGames() {
  document.querySelectorAll('.added-game').forEach(el => el.remove());
  const list = $('ownerGames'); list.replaceChildren();
  const valid = entries.map(e => ({...e, game: safeGame(e.value)})).filter(e => e.game);
  $('addedCount').textContent = `${valid.length} ${valid.length === 1 ? 'game' : 'games'}`;
  document.querySelector('.game-count').textContent = `${String(valid.length + 1).padStart(2, '0')} ${valid.length === 0 ? 'GAME' : 'GAMES'}`;
  if (!valid.length) list.append(node('p', 'owner-empty', 'No added games yet. Your first game will show up here.'));
  for (const entry of valid) {
    const game = entry.game;
    const card = node('a', 'card added-game');
    card.href = game.url; card.target = '_blank'; card.rel = 'noopener noreferrer';
    card.setAttribute('aria-label', `${game.title} — play game (opens a new tab)`);
    const art = node('div', 'added-art'); art.setAttribute('aria-hidden', 'true'); art.textContent = '✳';
    if (game.coverCid) maypop.drive.imageUrl(game.coverCid).then(src => {
      const image = node('img', 'added-cover'); image.src = src; image.alt = ''; image.addEventListener('error', () => image.remove()); art.append(image);
    }).catch(() => {});
    const body = node('div', 'card-body');
    body.append(node('span', 'featured-label', '●  GAME LINK'), node('h3', '', game.title), node('p', '', game.description));
    const foot = node('div', 'card-foot');
    foot.append(node('span', 'stat', 'Opens in a new tab'), node('span', 'play', 'LET’S PLAY  ↗'));
    body.append(foot); card.append(art, body);
    document.querySelector('.cards').insertBefore(card, document.querySelector('.card.soon'));
    const row = node('div', 'owner-game');
    const details = node('div', 'owner-game-details');
    details.append(node('strong', '', game.title), node('span', '', game.url));
    const controls = node('div', 'owner-game-controls');
    const edit = node('button', '', 'Edit'); edit.type = 'button'; edit.setAttribute('aria-label', `Edit ${game.title}`);
    edit.addEventListener('click', () => {
      editingKey = entry.key; urlField.value = game.url; titleField.value = game.title; descriptionField.value = game.description;
      clearPreviewUrl(); selectedCover = null; coverField.value = ''; currentCover = game.coverCid; setCoverPreview(null);
      if (currentCover) maypop.drive.imageUrl(currentCover).then(src => { if (editingKey === entry.key && !selectedCover && currentCover === game.coverCid) setCoverPreview(src); }).catch(() => {});
      $('formTitle').textContent = 'Edit game'; $('saveGame').textContent = 'Save changes'; $('cancelEdit').hidden = false; message.textContent = ''; titleField.focus();
    });
    const remove = node('button', '', 'Remove'); remove.type = 'button'; remove.setAttribute('aria-label', `Remove ${game.title}`);
    remove.addEventListener('click', async () => {
      if (!canManage || !window.confirm(`Remove ${game.title} from the arcade?`)) return;
      try { await maypop.kv.delete(entry.key); if (editingKey === entry.key) resetForm(); message.textContent = 'Game removed from the arcade.'; }
      catch { message.textContent = 'Could not remove this game. Please try again.'; }
    });
    controls.append(edit, remove); row.append(details, controls); list.append(row);
  }
  filterGames();
}
function filterGames() {
  const query = $('gameSearch').value.trim().toLowerCase();
  const cards = document.querySelectorAll('.cards a.card');
  let visible = 0;
  cards.forEach(card => {
    const match = !query || card.textContent.toLowerCase().includes(query);
    card.hidden = !match;
    if (match) visible++;
  });
  document.querySelector('.card.soon').hidden = !!query;
  $('searchEmpty').hidden = visible > 0;
}
$('gameSearch').addEventListener('input', filterGames);
function updateAccess() {
  canManage = !!maypop.user && !maypop.user.isAnonymous && ['admin', 'editor'].includes(maypop.user.role) && maypop.mode === 'read-write';
  $('ownerOpen').hidden = false;
  $('ownerOpen').textContent = canManage ? 'Owner panel ↗' : 'Owner login ↗';
  $('ownerLogout').hidden = !canManage;
  if (!canManage && dialog.open) dialog.close();
}
$('ownerOpen').addEventListener('click', () => { if (canManage) { message.textContent = ''; dialog.showModal(); } else { $('loginMessage').textContent = ''; $('loginDialog').showModal(); } });
$('loginClose').addEventListener('click', () => $('loginDialog').close());
$('loginForm').addEventListener('submit', async (event) => {
  event.preventDefault(); $('loginMessage').textContent = 'Signing in…';
  try { await maypop.login($('loginUser').value, $('loginPassword').value); $('loginPassword').value = ''; $('loginDialog').close(); updateAccess(); dialog.showModal(); }
  catch (error) { $('loginMessage').textContent = error.message; }
});
$('ownerLogout').addEventListener('click', async () => { await maypop.logout(); updateAccess(); });
$('ownerClose').addEventListener('click', () => dialog.close());
$('cancelEdit').addEventListener('click', () => { resetForm(); message.textContent = ''; });
$('writeDescription').addEventListener('click', async () => {
  const url = validUrl(urlField.value);
  if (!url) { message.textContent = 'Enter a valid game link first.'; urlField.focus(); return; }
  const button = $('writeDescription'); button.disabled = true; button.textContent = '✳  Reading the game…'; message.textContent = '';
  try {
    let preview = null;
    try { preview = await maypop.link.unfurl(url); } catch { /* The AI can still try the public URL. */ }
    if (preview?.title && !titleField.value.trim()) titleField.value = preview.title.slice(0, 100);
    button.textContent = '✳  Writing your description…';
    const result = await maypop.ai.chat({ model: 'smart', messages: [
      { role: 'system', content: 'You write accurate, friendly descriptions for a family-friendly game arcade. Use only information supplied or found at the link. Do not invent gameplay. Return just one short plain-text description, no markdown or title. If there is insufficient information, say so briefly.' },
      { role: 'user', content: `Look at this public game link and write a short description for players. Link: ${url}\nPage title: ${preview?.title || 'not available'}\nPage description: ${preview?.description || 'not available'}` }
    ] });
    const text = result.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('empty');
    descriptionField.value = text.slice(0, 500);
    message.textContent = 'Description ready. Review it before adding the game.';
  } catch (error) { message.textContent = error.message || 'Couldn’t write a description just now. You can write one yourself and still add the game.'; }
  finally { button.disabled = false; button.textContent = '✳  Write description with AI'; }
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!canManage) return;
  const url = validUrl(urlField.value), title = titleField.value.trim(), description = descriptionField.value.trim();
  if (!url) { message.textContent = 'Please enter a valid http or https game link.'; return; }
  if (!title || !description) { message.textContent = 'Add a title and description before continuing.'; return; }
  const slug = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  if (!editingKey && !slug) { message.textContent = 'Use at least one letter or number in the title.'; return; }
  const key = editingKey || `games/${slug}`;
  if (!editingKey && entries.some(entry => entry.key === key)) { message.textContent = 'A game with that title already exists. Edit it below or choose a different title.'; return; }
  $('saveGame').disabled = true;
  try {
    let coverCid = currentCover;
    if (selectedCover) { message.textContent = 'Uploading cover image…'; const uploaded = await maypop.drive.upload(selectedCover); coverCid = uploaded.cid; }
    await maypop.kv.set(key, { title, url, description, ...(coverCid ? { coverCid } : {}) });
    const wasEditing = !!editingKey; resetForm();
    message.textContent = wasEditing ? 'Game updated in the arcade.' : 'Game added to the arcade!';
  } catch { message.textContent = 'Could not save the game or its cover. Please try again.'; }
  finally { $('saveGame').disabled = false; }
});
maypop.ready().then(() => {
  updateAccess(); maypop.on('modechange', updateAccess);
  maypop.kv.subscribe('games/', (next) => { entries = next; renderGames(); });
}).catch(() => { message.textContent = 'The arcade could not load. Please refresh and try again.'; });
