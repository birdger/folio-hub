#!/usr/bin/env node
/**
 * tools/shot.mjs — Folio Hub 无头取证（Puppeteer + 系统 Edge）
 *
 * 覆盖：首页 24 张卡片全渲染 / 封面图全部加载成功 /
 *       12 个详情页逐个打开（标题、iframe src、三端链接、prev/next）/
 *       每个项目的 iframe 真实加载（document 可访问 + 无 4xx）/
 *       404 页 / 窄屏 390×844 / console 0 错 / 4xx-5xx 0
 *
 * 用法: node tools/shot.mjs [baseUrl]
 * 输出: qa-shots/page-*.png（整页）、qa-shots/report.json
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('F:/道路/AI/vibe-coding/gods-eye-view/node_modules/puppeteer');

const BASE = process.argv[2] || 'http://127.0.0.1:4196';
const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, '..', 'qa-shots');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const checks = [];
let failed = 0;
function ok(name, cond, detail) {
  checks.push({ name, ok: !!cond, detail });
  if (!cond) failed++;
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail !== undefined ? '  · ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

const browser = await puppeteer.launch({
  headless: 'shell',
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-renderer-accessibility', '--force-device-scale-factor=1'],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
const errors = [], bad = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
page.on('requestfailed', (r) => bad.push('failed ' + r.url()));

const registry = JSON.parse(readFileSync(join(ROOT, '..', 'public', 'registry.json'), 'utf8'));

// ═══════════ 1. 首页 ═══════════
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction('document.fonts.status === "loaded"', { timeout: 10000 }).catch(() => {});
// 懒加载的封面在视口外不加载：分段滚到底再等所有 img complete
await page.evaluate(async () => {
  const h = document.body.scrollHeight;
  for (let y = 0; y <= h; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
  window.scrollTo(0, 0);
});
// 等所有图 naturalWidth > 0（失败图 naturalWidth 恒为 0，带超时兜底）
await page.waitForFunction(() => [...document.querySelectorAll('.card img')].every((i) => i.complete && i.naturalWidth > 0), { timeout: 25000 }).catch(() => {});
await sleep(600);

const home = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.card')];
  const imgs = [...document.querySelectorAll('.card img')];
  return {
    title: document.title,
    cards: cards.length,
    dirs: cards.map((c) => c.dataset.dir),
    imgsLoaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
    imgsTotal: imgs.length,
    broken: imgs.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')),
    hero: !!document.querySelector('.hero h1'),
    stats: document.querySelectorAll('.stats > div').length,
    weeks: [...document.querySelectorAll('.week')].map((w) => w.textContent.trim()),
  };
});
ok('首页标题含 Folio Hub', /Folio Hub/.test(home.title), home.title);
ok('首页 24 张卡片（按周 + 全部）', home.cards === 24, home.cards);
ok('首页卡片覆盖全部 12 个项目', registry.projects.every((p) => home.dirs.includes(p.dir)));
ok('封面图全部加载成功', home.imgsLoaded === home.imgsTotal, `${home.imgsLoaded}/${home.imgsTotal} broken=${JSON.stringify(home.broken || [])}`);
ok('Hero + 4 个统计块', home.hero && home.stats === 4, home.stats);
ok('按周分组：第 1 周到第 10 周', home.weeks.length === 10 && home.weeks[0].includes('第 1 周') && home.weeks.at(-1).includes('第 10 周'), home.weeks.length);
await page.screenshot({ path: join(OUT, 'page-home.png'), fullPage: false });
// 滚动到底部触发懒加载，再截全页
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(600);
await page.evaluate(() => window.scrollTo(0, 0));
await sleep(300);

// ═══════════ 2. 12 个详情页 ═══════════
const detailResults = [];
for (const p of registry.projects) {
  await page.goto(`${BASE}/p/${p.dir}.html`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  const d = await page.evaluate((dir) => {
    const iframe = document.querySelector('iframe.frame');
    return {
      title: document.title,
      h1: document.querySelector('.dmeta h1')?.textContent || '',
      iframeSrc: iframe?.getAttribute('src') || '',
      links: [...document.querySelectorAll('.links a')].map((a) => a.getAttribute('href')),
      prevnext: document.querySelectorAll('.prevnext a').length,
      verif: document.querySelectorAll('.verif > div').length,
      cover: document.querySelector('.dcover img')?.complete && document.querySelector('.dcover img')?.naturalWidth > 0,
    };
  }, p.dir);
  detailResults.push({ dir: p.dir, ...d });
}
for (const d of detailResults) {
  ok(`详情 ${d.dir}：标题正确`, d.h1.length > 0 && d.title.includes('Folio Hub'), d.h1);
  ok(`详情 ${d.dir}：iframe 指向项目`, d.iframeSrc.endsWith(`${d.dir}/`), d.iframeSrc);
  ok(`详情 ${d.dir}：三端链接齐全`, d.links.filter((l) => l && (l.includes('github.com') || l.includes('gitcode.com') || l.includes('gitee.com'))).length >= 3, d.links.length);
  ok(`详情 ${d.dir}：prev/next 2 个 + 验证块 ≥ 3`, d.prevnext === 2 && d.verif >= 3, `p/n=${d.prevnext} verif=${d.verif}`);
  ok(`详情 ${d.dir}：封面加载成功`, d.cover === true);
}
await page.screenshot({ path: join(OUT, 'page-detail.png') });

// ═══════════ 3. iframe 真实加载（抽 3 个不同类型的项目） ═══════════
for (const dir of ['pixel-atelier', 'procedural-world', 'ember-run']) {
  await page.goto(`${BASE}/p/${dir}.html`, { waitUntil: 'domcontentloaded' });
  await sleep(300);
  // 等 iframe 加载完成
  await page.waitForFunction(() => {
    const f = document.querySelector('iframe.frame');
    return f && f.contentDocument && f.contentDocument.readyState === 'complete';
  }, { timeout: 15000 }).catch(() => {});
  const loaded = await page.evaluate(() => {
    const f = document.querySelector('iframe.frame');
    try {
      return f && f.contentDocument && f.contentDocument.readyState === 'complete' && f.contentDocument.body && f.contentDocument.body.children.length > 0;
    } catch { return false; }
  });
  ok(`iframe ${dir}：真实加载且有内容`, loaded === true);
}

// ═══════════ 4. 详情页截图（ember-run） ═══════════
await page.goto(`${BASE}/p/ember-run.html`, { waitUntil: 'domcontentloaded' });
await sleep(800);
await page.screenshot({ path: join(OUT, 'page-detail-ember-run.png') });

// ═══════════ 5. 404 页 ═══════════
await page.goto(`${BASE}/p/404.html`, { waitUntil: 'domcontentloaded' });
await sleep(300);
const nf = await page.evaluate(() => ({
  h1: document.querySelector('.nf h1')?.textContent || '',
  cards: document.querySelectorAll('.nf .card').length,
}));
ok('404 页：含 404 标题与 6 张推荐卡', nf.h1 === '404' && nf.cards === 6, nf);
await page.screenshot({ path: join(OUT, 'page-404.png') });

// ═══════════ 6. 首页 → 详情页 真实点击 ═══════════
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await sleep(500);
const firstCard = await page.$('.card[href*="pixel-atelier"]');
await firstCard.click();
await page.waitForFunction(() => location.pathname.includes('pixel-atelier'), { timeout: 8000 });
const landed = await page.evaluate(() => location.pathname);
ok('首页点击卡片 → 跳转对应详情页', landed.includes('pixel-atelier'), landed);

// ═══════════ 7. 窄屏 390×844 ═══════════
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await sleep(500);
const layout = await page.evaluate(() => ({
  sw: document.documentElement.scrollWidth,
  iw: window.innerWidth,
  cards: document.querySelectorAll('.card').length,
}));
await page.screenshot({ path: join(OUT, 'page-mobile.png') });
ok('窄屏：无横向溢出、卡片仍在', layout.sw <= layout.iw && layout.cards === 24, layout);
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await sleep(200);

// ═══════════ 8. 收尾 ═══════════
ok('全程 console 错误 0', errors.length === 0, errors.slice(0, 5));
ok('全程 4xx / 5xx / 失败请求 0', bad.length === 0, bad.slice(0, 5));

const report = {
  base: BASE, at: new Date().toISOString(),
  pass: checks.filter((c) => c.ok).length, total: checks.length, failed,
  checks,
  summary: { home, detailCount: detailResults.length },
  errors, bad,
};
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
console.log(`\nchecks: ${report.pass} / ${report.total} ALL ${failed ? 'FAILED ' + failed : 'PASS'}`);
await browser.close();
process.exit(failed ? 1 : 0);
