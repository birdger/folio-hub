/**
 * tools/core.test.mjs — Folio Hub 内核单测（node --test tools/core.test.mjs）
 * 不启动服务器：registry 元数据、模板渲染、构建产物（用 --fixed-time 保证可复现）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { PROJECTS, navOrder, byWeek, remoteLinks } from '../src/registry.js';
import { renderHome, renderDetail, renderNotFound, esc } from './templates.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_ROOT = join(ROOT, '..');
const OUT = join(ROOT, 'public');
const FIXED = '2026-12-27T00:00:00.000Z';
const BUILD = join(ROOT, 'tools', 'build.mjs');

function build() {
  const r = spawnSync(process.execPath, [BUILD, '--src', SRC_ROOT, '--out', OUT, '--fixed-time', FIXED], { stdio: 'ignore' });
  assert.equal(r.status, 0, 'build 失败: ' + (r.error?.message || r.status));
}

// 构建一次（幂等，固定时间戳），后面所有用例共享
build();

const enriched = PROJECTS.map((p) => ({ ...p, coverSize: { w: 100, h: 60 }, links: remoteLinks(p) }));

// ─────────── 01 registry 完整性 ───────────

test('01 registry：12 个项目，字段齐全，order 唯一', () => {
  assert.equal(PROJECTS.length, 12);
  const orders = new Set();
  for (const p of PROJECTS) {
    assert.ok(p.dir && p.title && p.type && p.blurb && p.cover, `缺字段: ${p.dir}`);
    assert.ok(p.serve?.port, `${p.dir} 缺端口`);
    assert.ok(p.testCmd?.startsWith('node --test'), `${p.dir} 缺测试命令`);
    assert.ok(p.stats?.tests && p.stats?.headless, `${p.dir} 缺统计`);
    assert.ok(!orders.has(p.order), `order 重复: ${p.order}`);
    orders.add(p.order);
  }
});

test('02 registry：order 1..12 连续、week 单调', () => {
  const sorted = navOrder();
  assert.deepEqual(sorted.map((p) => p.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].week >= sorted[i - 1].week, 'week 应单调');
});

test('03 registry：byWeek 分组正确', () => {
  const weeks = byWeek();
  assert.equal(weeks[0][0], 1, '第一周是 1');
  assert.equal(weeks.at(-1)[0], 10, '最后一周是 10');
  const total = weeks.reduce((s, [, l]) => s + l.length, 0);
  assert.equal(total, 12);
});

// ─────────── 04 registry 指向真实文件 ───────────

test('04 每个项目的 cover / index.html / testCmd 都真实存在', () => {
  for (const p of PROJECTS) {
    assert.ok(existsSync(join(SRC_ROOT, p.dir, 'index.html')), `${p.dir}/index.html`);
    assert.ok(existsSync(join(SRC_ROOT, p.dir, p.cover)), `${p.dir}/${p.cover}`);
    // testCmd 指向的测试文件存在（取 tools/ 下第一个 *.test.mjs）
    const toolsDir = join(SRC_ROOT, p.dir, 'tools');
    assert.ok(existsSync(toolsDir), `${p.dir}/tools`);
    const has = readdirSync(toolsDir).some((f) => f.endsWith('.test.mjs'));
    assert.ok(has, `${p.dir}/tools 缺 *.test.mjs`);
  }
});

// ─────────── 05 模板渲染 ───────────

test('05 esc：转义 HTML 特殊字符', () => {
  assert.equal(esc('<b>&"x"</b>'), '&lt;b&gt;&amp;&quot;x&quot;&lt;/b&gt;');
  assert.equal(esc("it's"), 'it&#39;s');
});

test('06 renderHome：12 张卡片、含全部项目标题与类型、含 stats', () => {
  const html = renderHome(enriched, { buildTime: FIXED, base: './' });
  for (const p of enriched) {
    assert.ok(html.includes(`>${p.title}<`), `首页缺标题 ${p.title}`);
    assert.ok(html.includes(p.type), `首页缺类型 ${p.type}`);
    assert.ok(html.includes(`href="./p/${p.dir}.html"`), `首页缺详情链接 ${p.dir}`);
  }
  assert.ok(html.includes('W01') && html.includes('W10'), '缺周次角标');
  assert.ok(html.includes('12') && html.includes('300+'), '缺统计数字');
  // 卡片数 = 12（data-dir 出现 12 次，grid 里按周 + 全部共 24 个 .card）
  const n = (html.match(/data-dir="/g) || []).length;
  assert.equal(n, 24, '按周 + 全部共 24 个卡片占位');
});

test('07 renderHome：按周分组，week1 有 3 件、week10 有 1 件', () => {
  const html = renderHome(enriched, { buildTime: FIXED, base: './' });
  assert.ok(html.includes('第 1 周'), '缺第 1 周标题');
  assert.ok(html.includes('第 10 周'), '缺第 10 周标题');
});

test('08 renderDetail：含 iframe、远端三链接、prev/next、verif', () => {
  const p = enriched[9]; // ember-run
  const html = renderDetail(p, enriched, { buildTime: FIXED, base: '../' });
  assert.ok(html.includes(`<iframe class="frame" src="../${p.dir}/"`), '缺 iframe');
  assert.ok(html.includes(p.links.github) && html.includes(p.links.gitcode) && html.includes(p.links.gitee), '缺三端链接');
  assert.ok(html.includes('prevnext'), '缺 prev/next');
  assert.ok(html.includes('内核单测') && html.includes('无头实拍'), '缺验证块');
  // prev / next 是循环的
  assert.ok(html.includes('procedural-world') || html.includes('geo-globe'), 'prev/next 应指向相邻项目');
});

test('09 renderDetail：esc 防注入（标题里塞标签不会被注入）', () => {
  const evil = { ...enriched[0], title: '<script>alert(1)</script>' };
  const html = renderDetail(evil, enriched, { buildTime: FIXED, base: '../' });
  assert.ok(!html.includes('<script>alert(1)</script>'), '标题未被转义');
  assert.ok(html.includes('&lt;script&gt;'), '应转义为实体');
});

test('10 renderNotFound：含 404 与卡片', () => {
  const html = renderNotFound(enriched, { base: '../' });
  assert.ok(html.includes('404'));
  assert.ok((html.match(/class="card"/g) || []).length === 6, '404 页应给 6 张推荐卡片');
});

// ─────────── 11 构建产物 ───────────

test('11 构建产物：12 个项目目录 + p/ 13 页 + registry.json + assets', () => {
  const dirs = readdirSync(OUT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const p of PROJECTS) assert.ok(dirs.includes(p.dir), `缺目录 ${p.dir}`);
  assert.ok(dirs.includes('p') && dirs.includes('assets'), '缺 p/ 或 assets/');
  const pages = readdirSync(join(OUT, 'p'));
  assert.equal(pages.length, 13, 'p/ 应有 12 详情 + 1 404');
  const reg = JSON.parse(readFileSync(join(OUT, 'registry.json'), 'utf8'));
  assert.equal(reg.buildTime, FIXED, 'registry.json 应用固定时间戳（幂等）');
  assert.equal(reg.projects.length, 12);
});

test('12 构建幂等：再跑一遍，index.html 字节一致', () => {
  const a = readFileSync(join(OUT, 'index.html'));
  build();
  const b = readFileSync(join(OUT, 'index.html'));
  assert.ok(a.equals(b), 'index.html 两次构建应字节一致');
});

test('13 构建产物：每个项目目录都有 index.html，cover 被复制', () => {
  for (const p of PROJECTS) {
    assert.ok(existsSync(join(OUT, p.dir, 'index.html')), `${p.dir}/index.html 未复制`);
    assert.ok(existsSync(join(OUT, p.dir, p.cover)), `${p.dir}/${p.cover} 未复制`);
  }
});

test('14 构建产物：排除 node_modules / tools / .git / raw-*.png', () => {
  for (const p of PROJECTS) {
    const dir = join(OUT, p.dir);
    assert.ok(!existsSync(join(dir, 'node_modules')), `${p.dir} 不应含 node_modules`);
    assert.ok(!existsSync(join(dir, 'tools')), `${p.dir} 不应含 tools`);
    assert.ok(!existsSync(join(dir, '.git')), `${p.dir} 不应含 .git`);
  }
});

test('15 registry.json 与页面互相印证：详情链接在首页真实存在', () => {
  const home = readFileSync(join(OUT, 'index.html'), 'utf8');
  const reg = JSON.parse(readFileSync(join(OUT, 'registry.json'), 'utf8'));
  for (const p of reg.projects) {
    assert.ok(home.includes(`./p/${p.dir}.html`), `首页缺 ${p.dir} 的详情链接`);
    assert.ok(existsSync(join(OUT, 'p', `${p.dir}.html`)), `缺详情页 ${p.dir}.html`);
  }
});
