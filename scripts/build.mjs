// Static site builder. Reads keywords.json + data/*.json, writes public/.
import fs from 'node:fs';

const SITE = (process.env.SITE_URL || 'https://example.github.io/shop').replace(/\/$/, '');
const NAME = process.env.SITE_NAME || '가격비교 노트';
const DISCLOSURE = '이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';
const { cats, keywords } = JSON.parse(fs.readFileSync('keywords.json', 'utf8'));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
const kst = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const day = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

const CSS = `*{box-sizing:border-box}body{margin:0;font-family:-apple-system,"Malgun Gothic",sans-serif;color:#222;background:#f6f7f9;line-height:1.65}
a{color:#1a5fd0}.w{max-width:860px;margin:0 auto;padding:16px}header{background:#fff;border-bottom:1px solid #e3e6ea}
header .w{display:flex;justify-content:space-between;align-items:center}header a.l{font-weight:700;color:#111;text-decoration:none;font-size:18px}
.notice{background:#fff8e1;border:1px solid #f1dc99;padding:10px 12px;border-radius:8px;font-size:14px;margin:12px 0}
h1{font-size:24px;line-height:1.35;margin:8px 0}h2{font-size:19px;margin:28px 0 10px}
.card{display:flex;gap:14px;background:#fff;border:1px solid #e3e6ea;border-radius:10px;padding:12px;margin:10px 0}
.card img{width:110px;height:110px;object-fit:contain;flex:none;background:#fafafa}.card h3{font-size:15px;margin:0 0 6px;font-weight:600}
.price{font-size:18px;font-weight:700;color:#d0201a}.badge{display:inline-block;font-size:12px;background:#e8f1ff;color:#1a5fd0;border-radius:4px;padding:1px 6px;margin-left:6px}
.btn{display:inline-block;margin-top:8px;background:#1a5fd0;color:#fff;padding:7px 14px;border-radius:6px;text-decoration:none;font-size:14px}
.rk{font-weight:700;color:#888;margin-right:4px}table{border-collapse:collapse;width:100%;background:#fff;font-size:14px}td,th{border:1px solid #e3e6ea;padding:7px 9px;text-align:left}
ul.g{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}ul.g li{background:#fff;border:1px solid #e3e6ea;border-radius:8px;padding:10px}
footer{color:#777;font-size:13px;padding:24px 16px;text-align:center}.mut{color:#777;font-size:13px}@media(max-width:520px){.card img{width:84px;height:84px}}`;

const shell = (title, desc, path, body) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
<style>${CSS}</style></head><body><header><div class="w"><a class="l" href="${SITE}/">${esc(NAME)}</a><a href="${SITE}/about/">소개·고지</a></div></header>
<main class="w">${body}</main><footer>${esc(DISCLOSURE)}<br>가격과 재고는 수시로 바뀌며, 최종 가격은 쿠팡 상품 페이지에서 확인하세요.<br>© ${esc(NAME)}</footer></body></html>`;

const card = (p, i) => `<div class="card"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="110" height="110">
<div><h3><span class="rk">${i + 1}</span>${esc(p.name)}</h3><div><span class="price">${won(p.price)}</span>${p.rocket ? '<span class="badge">로켓배송</span>' : ''}${p.free ? '<span class="badge">무료배송</span>' : ''}</div>
<a class="btn" href="${esc(p.url)}" rel="nofollow sponsored noopener" target="_blank">쿠팡에서 가격 확인</a></div></div>`;

const pages = [];
const loaded = [];
for (const k of keywords) {
  const d = read(`data/${k.slug}.json`);
  if (d && d.products?.length >= 3) loaded.push({ k, d });
}
const bySlug = Object.fromEntries(loaded.map((x) => [x.k.slug, x]));

function keywordPage({ k, d }) {
  const ps = d.products;
  const prices = ps.map((p) => p.price).sort((a, b) => a - b);
  const med = prices[Math.floor(prices.length / 2)];
  const cheapest = ps.reduce((a, b) => (a.price <= b.price ? a : b));
  const rockets = ps.filter((p) => p.rocket);
  const cheapRocket = rockets.length ? rockets.reduce((a, b) => (a.price <= b.price ? a : b)) : null;
  const cat = cats[k.cat];
  const title = `${k.kw} 가격 비교 TOP ${ps.length} (${day(d.fetchedAt)} 기준)`;
  const desc = `${k.kw} 쿠팡 검색 상위 ${ps.length}개 상품의 가격대(${won(prices[0])}~${won(prices[prices.length - 1])})와 로켓배송 여부를 한 번에 비교하고, 고를 때 확인할 점을 정리했습니다.`;
  const related = loaded.filter((x) => x.k.cat === k.cat && x.k.slug !== k.slug).slice(0, 6);
  const body = `<p class="mut"><a href="${SITE}/">홈</a> › <a href="${SITE}/c/${k.cat}/">${esc(cat.name)}</a></p>
<h1>${esc(k.kw)} 가격 비교 TOP ${ps.length}</h1>
<div class="notice">${esc(DISCLOSURE)}</div>
<p>쿠팡에서 <b>${esc(k.kw)}</b>를 검색했을 때 상단에 노출된 ${ps.length}개 상품을 가격과 배송 조건 기준으로 정리했습니다. ${kst(d.fetchedAt)} (KST) 기준 가격대는 <b>${won(prices[0])}~${won(prices[prices.length - 1])}</b>, 중간값은 <b>${won(med)}</b>이고 이 중 ${rockets.length}개가 로켓배송입니다.</p>
<h2>한눈에 보기</h2>
<table><tr><th>구분</th><th>상품</th><th>가격</th></tr>
<tr><td>가장 저렴</td><td>${esc(cheapest.name)}</td><td>${won(cheapest.price)}</td></tr>
${cheapRocket ? `<tr><td>로켓배송 중 최저가</td><td>${esc(cheapRocket.name)}</td><td>${won(cheapRocket.price)}</td></tr>` : ''}
</table>
<h2>${esc(k.kw)} 상품 목록</h2>
${ps.map(card).join('\n')}
<h2>${esc(k.kw)} 고르기 전에 확인할 점</h2>
<ul>${cat.tips.map((t) => `<li>${esc(t)}</li>`).join('')}
<li>가격은 쿠폰, 와우 회원 할인, 옵션에 따라 달라질 수 있으니 구매 전 상품 페이지의 최종 결제 금액을 확인하세요.</li></ul>
${related.length ? `<h2>같은 분야 다른 비교</h2><ul class="g">${related.map((r) => `<li><a href="${SITE}/p/${r.k.slug}/">${esc(r.k.kw)}</a></li>`).join('')}</ul>` : ''}
<p class="mut">데이터 갱신: ${kst(d.fetchedAt)} (KST). 가격 변동 가능.</p>`;
  pages.push({ path: `/p/${k.slug}/`, html: shell(title, desc, `/p/${k.slug}/`, body), lastmod: day(d.fetchedAt) });
}
loaded.forEach(keywordPage);

// category pages
for (const [cid, c] of Object.entries(cats)) {
  const list = loaded.filter((x) => x.k.cat === cid);
  if (!list.length) continue;
  const body = `<p class="mut"><a href="${SITE}/">홈</a></p><h1>${esc(c.name)} 가격 비교 모음</h1><div class="notice">${esc(DISCLOSURE)}</div>
<ul class="g">${list.map((x) => `<li><a href="${SITE}/p/${x.k.slug}/">${esc(x.k.kw)}</a><br><span class="mut">${won(Math.min(...x.d.products.map((p) => p.price)))}부터</span></li>`).join('')}</ul>`;
  pages.push({ path: `/c/${cid}/`, html: shell(`${c.name} 가격 비교 모음`, `${c.name} 관련 상품을 키워드별로 가격 비교한 목록입니다.`, `/c/${cid}/`, body), lastmod: day(Date.now()) });
}

// home
const gold = read('data/_goldbox.json');
const homeBody = `<h1>${esc(NAME)}</h1><div class="notice">${esc(DISCLOSURE)}</div>
<p>쿠팡 상품의 가격대와 배송 조건을 키워드별로 정리하고 자동으로 갱신하는 가격 비교 모음입니다.</p>
${gold ? `<h2>오늘의 특가 (${kst(gold.fetchedAt)} 기준)</h2>${gold.products.slice(0, 8).map(card).join('\n')}` : ''}
${Object.entries(cats).map(([cid, c]) => {
    const list = loaded.filter((x) => x.k.cat === cid);
    return list.length ? `<h2><a href="${SITE}/c/${cid}/">${esc(c.name)}</a></h2><ul class="g">${list.map((x) => `<li><a href="${SITE}/p/${x.k.slug}/">${esc(x.k.kw)}</a></li>`).join('')}</ul>` : '';
  }).join('')}`;
pages.push({ path: '/', html: shell(`${NAME} - 쿠팡 가격 비교 모음`, '쿠팡 인기 상품의 가격대와 로켓배송 여부를 키워드별로 비교합니다.', '/', homeBody), lastmod: day(Date.now()) });

// about
pages.push({ path: '/about/', lastmod: day(Date.now()), html: shell('소개 및 고지', '사이트 운영 방식과 쿠팡 파트너스 고지', '/about/', `<h1>소개 및 고지</h1><div class="notice">${esc(DISCLOSURE)}</div>
<p>이 사이트는 쿠팡 파트너스 Open API로 받은 상품 정보(상품명, 가격, 배송 조건)를 키워드별로 정리해 보여줍니다. 상품 목록은 쿠팡 검색 노출 순서를 따르며, 데이터는 자동으로 주기적으로 갱신됩니다.</p>
<p>표시된 가격은 갱신 시점의 값이라 실제 결제 금액과 다를 수 있습니다. 구매 전 쿠팡 상품 페이지에서 최종 가격, 재고, 배송 조건을 확인해 주세요.</p>
<p>상품의 링크를 통해 구매가 이루어지면 쿠팡 파트너스를 통해 운영자가 수수료를 받을 수 있으며, 구매자가 추가로 내는 비용은 없습니다.</p>`) });

fs.rmSync('public', { recursive: true, force: true });
for (const p of pages) {
  const dir = 'public' + p.path;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + 'index.html', p.html);
}
fs.writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${SITE}${p.path}</loc><lastmod>${p.lastmod}</lastmod></url>`).join('')}</urlset>`);
fs.writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync('public/.nojekyll', '');
if (fs.existsSync('static')) for (const f of fs.readdirSync('static')) fs.copyFileSync('static/' + f, 'public/' + f);
console.log('pages', pages.length, 'keyword pages', loaded.length);
