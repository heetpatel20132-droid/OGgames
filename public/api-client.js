let listener = () => {};
async function request(path, value) {
  const options = value === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) };
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Please try again.');
  return data;
}
async function sync() { listener(await request('/api/games')); }
export const client = {
  user: null, mode: 'read-only',
  async ready() { const session = await request('/api/session'); if (session.signedIn) { this.user = { role: 'admin', isAnonymous: false }; this.mode = 'read-write'; } },
  on() {},
  kv: { subscribe(prefix, cb) { listener = cb; void sync(); const timer = setInterval(() => { void sync().catch(() => {}); }, 15000); return () => clearInterval(timer); }, async set(key, value) { await request('/api/save', { key, value }); await sync(); }, async delete(key) { await request('/api/delete', { key }); await sync(); } },
  drive: {
    async upload(file) {
      const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Could not read image.')); reader.readAsDataURL(file); });
      return request('/api/cover', { image: dataUrl.split(',')[1] });
    },
    async imageUrl(cid) {
      if (typeof cid !== 'string' || !/^[a-f0-9]{48}\.(png|jpg|webp)$/.test(cid)) throw new Error('Invalid cover.');
      return `/covers/${cid}`;
    }
  },
  link: { async unfurl() { return null; } },
  ai: { async chat(requestBody) { const input = requestBody.messages.at(-1).content; const url = input.match(/Link: (\S+)/)?.[1]; const result = await request('/api/describe', { url }); return { choices: [{ message: { content: result.description } }] }; } },
  async login(username, password) { await request('/api/login', { username, password }); this.user = { role: 'admin', isAnonymous: false }; this.mode = 'read-write'; },
  async logout() { await request('/api/logout', {}); this.user = null; this.mode = 'read-only'; }
};
