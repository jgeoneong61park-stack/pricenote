// Fetch product data from Coupang Partners Open API. Rate limit: Search max 10/hour -> BATCH default 6.
import crypto from 'node:crypto';
import fs from 'node:fs';

const ACCESS = process.env.COUPANG_ACCESS_KEY;
const SECRET = process.env.COUPANG_SECRET_KEY;
const BATCH = Number(process.env.BATCH || 6);
if (!ACCESS || !SECRET) { console.log('no keys, skip'); process.exit(0); }

const HOST = 'https://api-gateway.coupang.com';
const BASE = '/v2/providers/affiliate_open_api/apis/openapi/products';

async function call(path, query) {
  const d = new Date().toISOString().substr(2, 17).replace(/[-:]/g, '') + 'Z';
  const sig = crypto.createHmac('sha256', SECRET).update(d + 'GET' + path + query).digest('hex');
  const r = await fetch(`${HOST}${path}${query ? '?' + query : ''}`, {
    headers: { Authorization: `CEA algorithm=HmacSHA256, access-key=${ACCESS}, signed-date=${d}, signature=${sig}` },
  });
  const text = await r.text();
  if (r.status !== 200) throw new Error(`HTTP ${r.status} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}
const slim = (p) => ({
  id: p.productId, name: p.productName, price: p.productPrice, image: p.productImage,
  url: p.productUrl, rocket: !!p.isRocket, free: !!p.isFreeShipping, cat: p.categoryName,
});

const { keywords } = JSON.parse(fs.readFileSync('keywords.json', 'utf8'));
fs.mkdirSync('data', { recursive: true });
const ageOf = (k) => { try { return JSON.parse(fs.readFileSync(`data/${k.slug}.json`, 'utf8')).fetchedAt; } catch { return 0; } };
const todo = keywords.map((k) => ({ k, t: ageOf(k) })).sort((a, b) => a.t - b.t).slice(0, BATCH);

let ok = 0;
for (const { k } of todo) {
  try {
    const j = await call(`${BASE}/search`, `keyword=${encodeURIComponent(k.kw)}&limit=10`);
    const products = (j.data?.productData || []).map(slim);
    if (products.length) {
      fs.writeFileSync(`data/${k.slug}.json`, JSON.stringify({ slug: k.slug, keyword: k.kw, fetchedAt: Date.now(), products }));
      ok++;
    }
    console.log(k.kw, products.length);
  } catch (e) {
    console.log('ERR', k.kw, e.message);
    break; // stop at first error to avoid being blocked for 24h
  }
  await new Promise((r) => setTimeout(r, 2500));
}

// goldbox (separate 100/hour bucket), refresh if older than 3h
try {
  const gp = 'data/_goldbox.json';
  let old = 0; try { old = JSON.parse(fs.readFileSync(gp, 'utf8')).fetchedAt; } catch {}
  if (Date.now() - old > 3 * 3600e3) {
    const j = await call(`${BASE}/goldbox`, '');
    const products = (j.data || []).slice(0, 20).map(slim);
    if (products.length) fs.writeFileSync(gp, JSON.stringify({ fetchedAt: Date.now(), products }));
    console.log('goldbox', products.length);
  }
} catch (e) { console.log('goldbox ERR', e.message); }
// Resolve ads-partners image redirects to the permanent coupangcdn URL (ad blockers block ads-partners.coupang.com)
let resolved = 0;
for (const f of fs.readdirSync('data').filter((x) => x.endsWith('.json'))) {
  const j = JSON.parse(fs.readFileSync('data/' + f, 'utf8'));
  let changed = false;
  for (const p of j.products) {
    if (!p.image || !p.image.includes('ads-partners.coupang.com')) continue;
    try {
      const r = await fetch(p.image, { redirect: 'manual' });
      const loc = r.headers.get('location');
      if (loc && loc.includes('coupangcdn.com')) { p.image = loc; changed = true; resolved++; }
    } catch {}
  }
  if (changed) fs.writeFileSync('data/' + f, JSON.stringify(j));
}
console.log('images resolved', resolved);
console.log('fetched', ok);
