// Static site builder. Reads keywords.json + guides.json + data/*.json, writes public/.
import fs from 'node:fs';

const SITE = (process.env.SITE_URL || 'https://example.github.io/shop').replace(/\/$/, '');
const NAME = process.env.SITE_NAME || '가격비교 노트';
const DISC = '쿠팡 파트너스 활동의 일환으로 일정액의 수수료를 제공받을 수 있습니다.';
const { cats, keywords } = JSON.parse(fs.readFileSync('keywords.json', 'utf8'));
const guides = JSON.parse(fs.readFileSync('guides.json', 'utf8'));
const heroes = (() => { try { return JSON.parse(fs.readFileSync('images.json', 'utf8')); } catch { return {}; } })();
const reviews = (() => { try { return JSON.parse(fs.readFileSync('reviews.json', 'utf8')); } catch { return {}; } })();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
const kst = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const md = (t) => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
const iso = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

const CSS = `*{box-sizing:border-box}body{margin:0;font-family:-apple-system,"Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#222;background:#f6f7f9;line-height:1.75;word-break:keep-all}
a{color:#1a5fd0}.w{max-width:820px;margin:0 auto;padding:16px}header{background:#fff;border-bottom:1px solid #e3e6ea}
header .w{display:flex;justify-content:space-between;align-items:center;padding:12px 16px}header a.l{font-weight:700;color:#111;text-decoration:none;font-size:18px}header a{font-size:14px}
.disc{color:#888;font-size:12.5px;margin:2px 0 10px}
h1{font-size:25px;line-height:1.4;margin:6px 0 8px}h2{font-size:19px;margin:34px 0 10px;padding-top:6px}h3{font-size:15px;margin:0 0 6px;font-weight:600}
.lead{font-size:16px}.sum{background:#fff;border:1px solid #e3e6ea;border-radius:10px;padding:4px 16px;margin:14px 0}
.sum div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #f0f1f3;font-size:15px}.sum div:last-child{border:0}.sum b{color:#d0201a}
.card{display:flex;gap:14px;background:#fff;border:1px solid #e3e6ea;border-radius:10px;padding:12px;margin:10px 0}
.card .im{width:116px;height:116px;flex:none;background:#fafafa;border-radius:6px;display:flex;align-items:center;justify-content:center;overflow:hidden}.card img{max-width:100%;max-height:100%;object-fit:contain}
.price{font-size:18px;font-weight:700;color:#d0201a}.badge{display:inline-block;font-size:12px;background:#e8f1ff;color:#1a5fd0;border-radius:4px;padding:1px 6px;margin-left:6px}
.chip{display:inline-block;font-size:12px;background:#f1f3f5;color:#555;border-radius:4px;padding:1px 7px;margin:2px 4px 0 0}
.btn{display:inline-block;margin-top:8px;background:#1a5fd0;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none;font-size:14px}
.rk{font-weight:700;color:#888;margin-right:5px}table{border-collapse:collapse;width:100%;background:#fff;font-size:14px;margin:8px 0}td,th{border:1px solid #e3e6ea;padding:8px 10px;text-align:left;vertical-align:top}th{background:#f6f7f9}
ul.g{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}ul.g li{background:#fff;border:1px solid #e3e6ea;border-radius:8px;padding:10px}
details{background:#fff;border:1px solid #e3e6ea;border-radius:8px;padding:10px 14px;margin:8px 0}summary{cursor:pointer;font-weight:600}
.box{background:#fff;border:1px solid #e3e6ea;border-radius:10px;padding:2px 18px 10px;margin:12px 0}
figure{margin:14px 0}figure img{width:100%;max-height:340px;object-fit:cover;border-radius:10px}figcaption{font-size:12px;color:#888;margin-top:4px}.top3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}.top3 a{display:block;background:#fff;border:1px solid #e3e6ea;border-radius:10px;padding:8px;text-decoration:none;color:#222;font-size:13px;text-align:center}.top3 img{width:100%;aspect-ratio:1;object-fit:contain;background:#fafafa;border-radius:6px}.top3 b{display:block;color:#d0201a;font-size:15px;margin-top:4px}.rv{background:#fafafa;border:1px solid #e3e6ea;border-radius:8px;padding:8px 12px;margin-top:8px;font-size:13.5px}.rv ul{margin:4px 0 0;padding-left:18px}.rv .pro{color:#157347}@media(max-width:520px){.top3{grid-template-columns:1fr}}
footer{color:#888;font-size:12.5px;padding:24px 16px;text-align:center}.mut{color:#777;font-size:13px}@media(max-width:520px){.card .im{width:88px;height:88px}h1{font-size:22px}}`;

const shell = (title, desc, path, body, ld = '') => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${path}">
${ld}<style>${CSS}</style></head><body><header><div class="w"><a class="l" href="${SITE}/">${esc(NAME)}</a><a href="${SITE}/about/">소개</a></div></header>
<main class="w">${body}</main><footer>${esc(DISC)}<br>가격과 재고는 수시로 바뀝니다. 최종 가격은 쿠팡 상품 페이지에서 확인하세요.</footer></body></html>`;

// spec chips extracted from the product name (only what is literally written there)
const SPEC = /(\d+(?:\.\d+)?\s?(?:㎡|평|L|ℓ|ml|mL|W|kW|kg|g|cm|mm|m|인치|인용|단|개입|개|매|세트|p|P|dB|mAh|V|Hz|%|색|인|구|ea|EA))(?![가-힣A-Za-z])/g;
const chips = (name) => [...new Set((name.match(SPEC) || []).map((s) => s.replace(/\s/g, '')))].slice(0, 5);
const brandOf = (name) => { const t = name.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim().split(/\s+/)[0] || ''; return t.replace(/[,，]/g, ''); };
const imgTag = (p) => `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="116" height="116" referrerpolicy="no-referrer">`;

const rvBlock = (p) => { const r = reviews[p.id]; if (!r || (!r.cons?.length && !r.pros?.length)) return ''; return `<div class="rv">${r.pros?.length ? `<b class="pro">상품평에서 자주 나온 좋은 점</b><ul>${r.pros.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}${r.cons?.length ? `<b style="display:block;margin-top:${r.pros?.length ? 8 : 0}px">상품평에서 자주 나온 아쉬운 점</b><ul>${r.cons.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}<span class="mut">쿠팡 상품평 ${r.read}개를 읽고 정리 (${esc(r.date)}). 아쉬운 점이 마음에 걸린다면 다른 상품도 비교해 보세요.</span></div>`; };
const chart = (ps) => { const m = Math.max(...ps.map((p) => p.price)); const rows = [...ps].sort((a, b) => a.price - b.price); const h = rows.length * 30 + 10; return `<svg viewBox="0 0 760 ${h}" width="100%" role="img" aria-label="상품별 가격 비교 막대 그래프" style="background:#fff;border:1px solid #e3e6ea;border-radius:10px">${rows.map((p, i) => { const w = Math.max(4, Math.round((p.price / m) * 360)); const nm = esc(p.name.length > 20 ? p.name.slice(0, 20) + '…' : p.name); return `<text x="10" y="${i * 30 + 25}" font-size="12" fill="#444">${nm}</text><rect x="250" y="${i * 30 + 11}" width="${w}" height="18" rx="3" fill="${p.rocket ? '#1a5fd0' : '#9aa5b5'}"/><text x="${256 + w}" y="${i * 30 + 25}" font-size="12" fill="#d0201a">${won(p.price)}</text>`; }).join('')}</svg><p class="mut">파란 막대는 로켓배송, 회색 막대는 일반 배송입니다.</p>`; };
const card = (p, i, showRank = true) => `<div class="card"><div class="im">${imgTag(p)}</div>
<div><h3>${showRank ? `<span class="rk">${i + 1}</span>` : ''}${esc(p.name)}</h3><div><span class="price">${won(p.price)}</span>${p.rocket ? '<span class="badge">로켓배송</span>' : ''}${p.free ? '<span class="badge">무료배송</span>' : ''}</div>
<div>${chips(p.name).map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
${rvBlock(p)}<a class="btn" href="${esc(p.url)}" rel="nofollow sponsored noopener" target="_blank">쿠팡에서 가격 확인</a></div></div>`;

const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? a : b; };
const pages = [];
const loaded = [];
for (const k of keywords) {
  const d = read(`data/${k.slug}.json`);
  if (d && d.products?.length >= 3) loaded.push({ k, d });
}

function keywordPage({ k, d }) {
  const ps = d.products;
  const byPrice = [...ps].sort((a, b) => a.price - b.price);
  const prices = byPrice.map((p) => p.price);
  const lo = prices[0], hi = prices[prices.length - 1];
  const med = prices[Math.floor(prices.length / 2)];
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const rockets = ps.filter((p) => p.rocket);
  const frees = ps.filter((p) => p.free);
  const cheapest = byPrice[0];
  const priciest = byPrice[byPrice.length - 1];
  const midPick = byPrice[Math.floor(byPrice.length / 2)];
  const cheapRocket = rockets.length ? [...rockets].sort((a, b) => a.price - b.price)[0] : null;
  const g = guides[k.cat];
  const cat = cats[k.cat];
  const t1 = prices[Math.floor(prices.length / 3)], t2 = prices[Math.floor((prices.length * 2) / 3)];
  const bands = [
    ['가격이 낮은 구간', byPrice.filter((p) => p.price <= t1)],
    ['중간 구간', byPrice.filter((p) => p.price > t1 && p.price <= t2)],
    ['가격이 높은 구간', byPrice.filter((p) => p.price > t2)],
  ];
  const brands = {};
  ps.forEach((p) => { const b = brandOf(p.name); if (b) brands[b] = (brands[b] || 0) + 1; });
  const topBrands = Object.entries(brands).sort((a, b) => b[1] - a[1]).slice(0, 4).filter((x) => x[1] >= 2);
  const spread = hi / Math.max(lo, 1);

  const title = `${k.kw} 가격 비교 TOP ${ps.length}, ${won(lo)}부터 (${md(d.fetchedAt)} 기준)`;
  const desc = `${k.kw} 쿠팡 인기 상품 ${ps.length}개를 가격순으로 비교했습니다. 가격대 ${won(lo)}~${won(hi)}, 로켓배송 ${rockets.length}개. 고르는 법과 자주 묻는 질문까지 정리했습니다.`;
  const related = loaded.filter((x) => x.k.cat === k.cat && x.k.slug !== k.slug).slice(0, 6);

  const ld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'ItemList', name: `${k.kw} 가격 비교`,
    itemListElement: ps.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: p.url })),
  })}</script>`;

  const faqs = [
    [`${k.kw}의 평균 가격은 얼마인가요?`, `${md(d.fetchedAt)} 기준 쿠팡 검색 상위 ${ps.length}개 상품의 평균 가격은 약 ${won(avg)}, 중간값은 ${won(med)}입니다. 가장 저렴한 상품은 ${won(lo)}, 가장 비싼 상품은 ${won(hi)}이며 가격 차이는 약 ${spread.toFixed(1)}배입니다.`],
    [`${k.kw}${jo(k.kw, '은', '는')} 로켓배송 상품이 많나요?`, `상위 ${ps.length}개 중 ${rockets.length}개가 로켓배송이고, ${frees.length}개가 무료배송입니다.${cheapRocket ? ` 로켓배송 상품 중 가장 저렴한 가격은 ${won(cheapRocket.price)}입니다.` : ''} 배송 조건은 쿠폰이나 회원 여부에 따라 달라질 수 있으니 상품 페이지에서 확인하세요.`],
    ...g.faq,
    ['표시된 가격은 실시간인가요?', `아닙니다. ${kst(d.fetchedAt)}(KST)에 가져온 값이며 쿠팡의 가격은 수시로 바뀝니다. 와우 회원 할인이나 쿠폰이 적용되면 실제 결제 금액이 다를 수 있습니다.`],
  ];

  const body = `<p class="mut"><a href="${SITE}/">홈</a> › <a href="${SITE}/c/${k.cat}/">${esc(cat.name)}</a></p>
<h1>${esc(k.kw)} 가격 비교 TOP ${ps.length}</h1>
<p class="disc">${esc(DISC)}</p>
<p class="lead">${esc(k.kw)}${jo(k.kw, '을', '를')} 찾을 때는 가격 차이가 생각보다 큽니다. 쿠팡 검색 상단에 노출된 ${ps.length}개 상품은 ${won(lo)}부터 ${won(hi)}까지 약 ${spread.toFixed(1)}배 차이가 났고, 이 중 ${rockets.length}개가 로켓배송이었습니다. 아래에서 예산대별 대표 상품과 가격 구간, 고르는 기준을 한 번에 볼 수 있습니다. (${kst(d.fetchedAt)} KST 기준)</p>
${heroes[k.cat] ? `<figure><img src="${esc(heroes[k.cat].thumb)}" alt="${esc(k.kw)} 관련 사진" loading="lazy"><figcaption>사진: ${esc(heroes[k.cat].artist)} / ${esc(heroes[k.cat].lic)} / <a href="${esc(heroes[k.cat].page)}" rel="nofollow noopener">Wikimedia Commons</a></figcaption></figure>` : ''}
<div class="top3">${ps.slice(0, 3).map((p) => `<a href="${esc(p.url)}" rel="nofollow sponsored noopener" target="_blank"><img src="${esc(p.image)}" alt="${esc(p.name)}" referrerpolicy="no-referrer"><span>${esc(p.name.length > 34 ? p.name.slice(0, 34) + '…' : p.name)}</span><b>${won(p.price)}</b></a>`).join('')}</div>
<div class="sum">
<div><span>가격대</span><b>${won(lo)} ~ ${won(hi)}</b></div>
<div><span>중간값 / 평균</span><b>${won(med)} / ${won(avg)}</b></div>
<div><span>로켓배송 비율</span><b>${rockets.length} / ${ps.length}개</b></div>
${cheapRocket ? `<div><span>로켓배송 최저가</span><b>${won(cheapRocket.price)}</b></div>` : ''}
</div>
<h2>예산별로 보면</h2>
<table><tr><th>구분</th><th>상품</th><th>가격</th></tr>
<tr><td>가장 저렴</td><td>${esc(cheapest.name)}</td><td>${won(cheapest.price)}</td></tr>
<tr><td>중간 가격대</td><td>${esc(midPick.name)}</td><td>${won(midPick.price)}</td></tr>
<tr><td>가장 비쌈</td><td>${esc(priciest.name)}</td><td>${won(priciest.price)}</td></tr>
${cheapRocket ? `<tr><td>로켓배송 중 최저가</td><td>${esc(cheapRocket.name)}</td><td>${won(cheapRocket.price)}</td></tr>` : ''}
</table>
<p>가격 차이는 용량, 구성, 브랜드, 기능에 따라 생깁니다. 낮은 가격대는 기본 기능 위주인 경우가 많고, 높은 가격대는 추가 기능이나 대용량 구성이 포함되는 경우가 많습니다. 어떤 기능이 꼭 필요한지 먼저 정한 뒤 해당 가격 구간에서 비교하면 선택이 빨라집니다.</p>
<h2>상품별 가격 그래프</h2>
${chart(ps)}
<h2>가격 구간 분포</h2>
<table><tr><th>구간</th><th>가격 범위</th><th>상품 수</th></tr>
${bands.filter((b) => b[1].length).map((b) => `<tr><td>${b[0]}</td><td>${won(b[1][0].price)} ~ ${won(b[1][b[1].length - 1].price)}</td><td>${b[1].length}개</td></tr>`).join('')}</table>
${topBrands.length ? `<p>상위 ${ps.length}개 중 상품명에 자주 등장한 이름은 ${topBrands.map((b) => `<b>${esc(b[0])}</b>(${b[1]}개)`).join(', ')}입니다. 상품명 첫 단어를 기준으로 센 값이라 브랜드명이 아닌 경우도 있습니다.</p>` : ''}
<h2>${esc(k.kw)} 상품 목록</h2>
<p class="mut">쿠팡 검색 노출 순서입니다. 상품명에 적힌 규격은 아이콘으로 따로 표시했습니다.</p>
${ps.map((p, i) => card(p, i)).join('\n')}
${(() => { const rv = ps.filter((p) => reviews[p.id] && (reviews[p.id].cons?.length || reviews[p.id].pros?.length)); const nm = (p) => esc(p.name.length > 30 ? p.name.slice(0, 30) + '…' : p.name); return rv.length ? `<h2>상품평으로 본 장점과 단점</h2><p>목록 상위 상품의 쿠팡 상품평을 읽고, 여러 사람이 반복해서 언급한 점만 정리했습니다. 좋은 점이 내게 필요한 것인지, 아쉬운 점이 내게 참을 만한 것인지 비교해 보세요.</p><table><tr><th>상품</th><th>좋다는 의견</th><th>아쉽다는 의견</th></tr>${rv.map((p) => `<tr><td>${nm(p)}</td><td>${(reviews[p.id].pros || []).map((x) => esc(x.replace(/ \(\d+건\)/, ''))).join('<br>') || '-'}</td><td>${(reviews[p.id].cons || []).slice(0, 3).map((x) => esc(x.replace(/ \(\d+건\)/, ''))).join('<br>') || '-'}</td></tr>`).join('')}</table>` : ''; })()}
<h2>${esc(k.kw)} 고르는 법</h2>
<div class="box">${g.sections.map((s) => `<h3 style="margin-top:14px;font-size:16px">${esc(s[0])}</h3><p>${esc(s[1])}</p>`).join('')}</div>
<h2>자주 묻는 질문</h2>
${faqs.map((f) => `<details open><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('')}
${related.length ? `<h2>같은 분야 다른 비교</h2><ul class="g">${related.map((r) => `<li><a href="${SITE}/p/${r.k.slug}/">${esc(r.k.kw)}</a><br><span class="mut">${won(Math.min(...r.d.products.map((p) => p.price)))}부터</span></li>`).join('')}</ul>` : ''}
<p class="mut">데이터 출처: 쿠팡 파트너스 Open API. 갱신 ${kst(d.fetchedAt)} (KST). 가격 변동 가능. ${esc(DISC)}</p>`;
  pages.push({ path: `/p/${k.slug}/`, html: shell(title, desc, `/p/${k.slug}/`, body, ld), lastmod: iso(d.fetchedAt) });
}
loaded.forEach(keywordPage);

for (const [cid, c] of Object.entries(cats)) {
  const list = loaded.filter((x) => x.k.cat === cid);
  if (!list.length) continue;
  const body = `<p class="mut"><a href="${SITE}/">홈</a></p><h1>${esc(c.name)} 가격 비교 모음</h1><p class="disc">${esc(DISC)}</p>
<p>${esc(c.name)} 분야에서 자주 찾는 키워드별로 쿠팡 인기 상품의 가격대를 비교한 페이지입니다. 관심 있는 키워드를 눌러 가격 분포와 고르는 기준을 확인하세요.</p>
<ul class="g">${list.map((x) => `<li><a href="${SITE}/p/${x.k.slug}/">${esc(x.k.kw)}</a><br><span class="mut">${won(Math.min(...x.d.products.map((p) => p.price)))}부터</span></li>`).join('')}</ul>`;
  pages.push({ path: `/c/${cid}/`, html: shell(`${c.name} 가격 비교 모음`, `${c.name} 관련 상품을 키워드별로 가격 비교한 목록입니다.`, `/c/${cid}/`, body), lastmod: iso(Date.now()) });
}

const gold = read('data/_goldbox.json');
const homeBody = `<h1>${esc(NAME)}</h1><p class="disc">${esc(DISC)}</p>
<p class="lead">쿠팡 상품의 가격대, 로켓배송 여부, 고르는 기준을 키워드별로 정리한 가격 비교 모음입니다. 데이터는 쿠팡 파트너스 Open API로 자동 갱신됩니다.</p>
${Object.entries(cats).map(([cid, c]) => {
    const list = loaded.filter((x) => x.k.cat === cid);
    return list.length ? `<h2><a href="${SITE}/c/${cid}/">${esc(c.name)}</a></h2><ul class="g">${list.map((x) => `<li><a href="${SITE}/p/${x.k.slug}/">${esc(x.k.kw)}</a><br><span class="mut">${won(Math.min(...x.d.products.map((p) => p.price)))}부터</span></li>`).join('')}</ul>` : '';
  }).join('')}
${gold ? `<h2>오늘의 특가 (${kst(gold.fetchedAt)} 기준)</h2>${gold.products.slice(0, 6).map((p, i) => card(p, i, false)).join('\n')}` : ''}`;
pages.push({ path: '/', html: shell(`${NAME} - 쿠팡 가격 비교 모음`, '쿠팡 인기 상품의 가격대와 로켓배송 여부를 키워드별로 비교하고 고르는 법을 정리합니다.', '/', homeBody), lastmod: iso(Date.now()) });

pages.push({ path: '/about/', lastmod: iso(Date.now()), html: shell('소개', '사이트 운영 방식', '/about/', `<h1>소개</h1><p class="disc">${esc(DISC)}</p>
<p>이 사이트는 쿠팡 파트너스 Open API가 제공하는 상품명, 가격, 배송 조건을 키워드별로 정리해 보여줍니다. 목록의 순서는 쿠팡 검색 노출 순서이며 자동으로 주기적으로 갱신됩니다.</p>
<p>표시된 가격은 갱신 시점의 값이라 실제 결제 금액과 다를 수 있습니다. 구매 전 쿠팡 상품 페이지에서 최종 가격, 재고, 배송 조건을 확인해 주세요.</p>
<p>상품 링크로 구매가 이루어지면 쿠팡 파트너스를 통해 운영자가 수수료를 받을 수 있으며, 구매자가 추가로 내는 비용은 없습니다.</p>`) });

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
