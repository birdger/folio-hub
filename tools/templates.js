/**
 * tools/templates.js — 首页 / 详情页 / 404 的 HTML 模板（纯函数，返回字符串，可单测）
 * 所有用户数据（标题、blurb）都过 esc()，防注入。
 */

export const esc = (s) => String(s)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

function head(title, base) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="一个 12 周、12 个作品的前端作品集：3D 地球、WebGL 粒子、GLSL、程序化地形、像素画编辑器……每个都有单测与无头实拍。">
  <link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${base}assets/style.css">
</head>
<body>`;
}

function foot(buildTime, base) {
  return `
<footer class="foot">
  <span>Folio Hub · built ${esc(buildTime)}</span>
  <span>12 个项目 · 每个都有 <code>node --test</code> + 无头实拍</span>
</footer>
<script type="module" src="${base}assets/main.js"></script>
</body>
</html>`;
}

function header(base, active) {
  return `
<header class="top">
  <a class="brand" href="${base}index.html">
    <span class="mark"></span>
    <span class="bt"><b>Folio Hub</b><i>欧令桥 · 12 周作品集</i></span>
  </a>
  <nav class="nav">
    <a href="${base}index.html"${active === 'home' ? ' class="on"' : ''}>首页</a>
    <a href="${base}index.html#weeks">按周</a>
    <a href="${base}index.html#all">全部</a>
    <a href="https://github.com/birdger" target="_blank" rel="noopener">GitHub ↗</a>
  </nav>
</header>`;
}

function card(p, base) {
  const cover = p.coverSize
    ? `<img src="${base}${p.dir}/${p.cover}" alt="${esc(p.title)}" width="${p.coverSize.w}" height="${p.coverSize.h}" loading="lazy">`
    : `<div class="nocover">${esc(p.title.slice(0, 1))}</div>`;
  return `
<a class="card" href="${base}p/${p.dir}.html" data-dir="${esc(p.dir)}" data-week="${p.week}">
  <figure>${cover}<figcaption><span class="wk">W${String(p.week).padStart(2, '0')}</span><span class="tp">${esc(p.type)}</span></figcaption></figure>
  <div class="cb">
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.blurb)}</p>
    <div class="tags">${p.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    <div class="meta"><span class="tests">${esc(p.stats.tests)}</span><span class="dot">·</span><span>${esc(p.stats.headless)}</span></div>
  </div>
</a>`;
}

function groupByWeek(projects) {
  const m = new Map();
  for (const p of projects) {
    if (!m.has(p.week)) m.set(p.week, []);
    m.get(p.week).push(p);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0])
    .map(([week, list]) => ({ week, list: list.slice().sort((a, b) => a.order - b.order) }));
}

export function renderHome(projects, { buildTime, base }) {
  const weeks = groupByWeek(projects);
  const all = projects.slice().sort((a, b) => a.order - b.order);
  return `${head('Folio Hub · 欧令桥的 12 周作品集', base)}
${header(base, 'home')}
<section class="hero">
  <p class="kicker">12 WEEKS · 12 BUILDS · EVERY ONE TESTED</p>
  <h1>十二周，十二件作品。<br><em>每一件都能跑、能测、能复现。</em></h1>
  <p class="lede">从 3D 地球到 WebGL 粒子，从 GLSL 滤镜到程序化地形，从跑酷游戏到像素画编辑器。<br>
  每个项目都有 <code>node --test</code> 的内核单测、无头浏览器的实拍截图、以及三端同步的源码。</p>
  <div class="cta">
    <a class="btn primary" href="#all">浏览全部 ↓</a>
    <a class="btn" href="https://github.com/birdger" target="_blank" rel="noopener">GitHub ↗</a>
  </div>
  <dl class="stats">
    <div><dt>12</dt><dd>个项目</dd></div>
    <div><dt>3</dt><dd>渲染后端<br>Canvas2D / WebGL2 / GLSL</dd></div>
    <div><dt>300+</dt><dd>单测断言</dd></div>
    <div><dt>3</dt><dd>远端同步<br>GitHub / GitCode / Gitee</dd></div>
  </dl>
</section>

<main class="wrap">
  <section id="weeks">
    <h2 class="sec">按周浏览</h2>
    ${weeks.map(({ week, list }) => `
    <h3 class="week">第 ${week} 周 <span>${list.length} 件</span></h3>
    <div class="grid">${list.map((p) => card(p, base)).join('')}</div>`).join('')}
  </section>

  <section id="all">
    <h2 class="sec">全部作品 <span class="count">${all.length}</span></h2>
    <div class="grid">${all.map((p) => card(p, base)).join('')}</div>
  </section>
</main>
${foot(buildTime, base)}`;
}

export function renderDetail(p, all, { buildTime, base }) {
  const rel = base; // 详情页在 /p/ 下，调用方应传 '../'
  const nav = all.slice().sort((a, b) => a.order - b.order);
  const i = nav.findIndex((x) => x.dir === p.dir);
  const prev = nav[(i - 1 + nav.length) % nav.length];
  const next = nav[(i + 1) % nav.length];
  const cover = p.coverSize
    ? `<img src="${rel}${p.dir}/${p.cover}" alt="${esc(p.title)}" width="${p.coverSize.w}" height="${p.coverSize.h}">`
    : '';
  return `${head(p.title + ' · Folio Hub', rel)}
${header(rel)}
<main class="wrap detail">
  <nav class="crumb">
    <a href="${rel}index.html">首页</a><span>/</span>
    <a href="${rel}index.html#weeks">第 ${p.week} 周</a><span>/</span>
    <b>${esc(p.title)}</b>
  </nav>

  <div class="dhead">
    <div class="dmeta">
      <p class="kicker">W${String(p.week).padStart(2, '0')} · ${esc(p.type)}</p>
      <h1>${esc(p.title)}</h1>
      <p class="lede">${esc(p.blurb)}</p>
      <div class="tags">${p.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="links">
        <a class="btn primary" href="${rel}${p.dir}/" target="_blank" rel="noopener">全屏运行 ↗</a>
        <a class="btn" href="${p.links.github}" target="_blank" rel="noopener">GitHub ↗</a>
        <a class="btn" href="${p.links.gitcode}" target="_blank" rel="noopener">GitCode ↗</a>
        <a class="btn" href="${p.links.gitee}" target="_blank" rel="noopener">Gitee ↗</a>
      </div>
      <dl class="verif">
        <div><dt>内核单测</dt><dd><code>${esc(p.testCmd)}</code></dd></div>
        <div><dt>测试</dt><dd>${esc(p.stats.tests)}</dd></div>
        <div><dt>无头实拍</dt><dd>${esc(p.stats.headless)}</dd></div>
      </dl>
    </div>
    <figure class="dcover">${cover}</figure>
  </div>

  <div class="frame-wrap">
    <div class="frame-bar">
      <span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
      <span class="furl">${esc(p.dir)}/index.html</span>
      <a href="${rel}${p.dir}/" target="_blank" rel="noopener" class="fopen">新窗口打开 ↗</a>
    </div>
    <iframe class="frame" src="${rel}${p.dir}/" title="${esc(p.title)}" loading="lazy" allow="autoplay; microphone; fullscreen; gamepad; clipboard-read; clipboard-write"></iframe>
  </div>

  <nav class="prevnext">
    <a href="${rel}p/${prev.dir}.html">← ${esc(prev.title)}</a>
    <a href="${rel}p/${next.dir}.html">${esc(next.title)} →</a>
  </nav>
</main>
${foot(buildTime, rel)}`;
}

export function renderNotFound(projects, { base }) {
  return `${head('404 · Folio Hub', base)}
${header(base)}
<main class="wrap"><div class="nf">
  <h1>404</h1>
  <p>没有找到这个作品。从下面挑一个？</p>
  <div class="grid">${projects.slice(0, 6).map((p) => card(p, base)).join('')}</div>
</div></main>
</body>
</html>`;
}
