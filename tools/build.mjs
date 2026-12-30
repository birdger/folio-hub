import { mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS, remoteLinks, GITHUB_BASE, GITCODE_BASE, GITEE_BASE } from '../src/registry.js';
import { renderHome, renderDetail, renderNotFound } from './templates.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};

const SRC = opt('src', join(ROOT, '..', '..'));
const OUT = opt('out', join(ROOT, '..', 'public'));
const FIXED_TIME = opt('fixed-time', null);
const BASE_HREF = opt('base', './');

// cpSync 在 Windows 中文路径下会让进程直接崩（exit 127），改用手动递归复制
function copyFileManual(s, d) {
  mkdirSync(dirname(d), { recursive: true });
  writeFileSync(d, readFileSync(s));
}

function copyDirManual(s, d, filter) {
  mkdirSync(d, { recursive: true });
  for (const entry of readdirSync(s, { withFileTypes: true })) {
    const sp = join(s, entry.name), dp = join(d, entry.name);
    if (entry.isDirectory()) copyDirManual(sp, dp, filter);
    else if (!filter || filter(sp, entry.name)) copyFileManual(sp, dp);
  }
}

const EXCLUDE = new Set(['.git', 'node_modules', 'tools', '.DS_Store', 'Thumbs.db']);
function copyProject(srcDir, outDir) {
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    if (EXCLUDE.has(entry.name)) continue;
    if (entry.name.endsWith('.log')) continue;
    const s = join(srcDir, entry.name), d = join(outDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'qa-shots') {
        mkdirSync(d, { recursive: true });
        for (const f of readdirSync(s, { withFileTypes: true })) {
          const sp = join(s, f.name), dp = join(d, f.name);
          if (f.isDirectory()) {
            copyDirManual(sp, dp); // qa-shots/verify/ 等子目录整目录
          } else if (f.name.endsWith('.png') && !f.name.startsWith('raw-') && !f.name.startsWith('page-')) {
            copyFileManual(sp, dp);
          }
        }
      } else {
        copyDirManual(s, d);
      }
    } else {
      copyFileManual(s, d);
    }
  }
}

function pngSize(file) {
  try {
    const b = readFileSync(file);
    if (b.length < 24 || b[0] !== 0x89 || b[1] !== 0x50) return null;
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  } catch { return null; }
}

function fileSize(file) { try { return statSync(file).size; } catch { return 0; } }

const start = Date.now();
const buildTime = FIXED_TIME || new Date().toISOString();

// 1. 清空 OUT，并复制门户自身的静态资源
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const ASSETS = join(ROOT, '..', 'src', 'assets');
copyDirManual(ASSETS, join(OUT, 'assets'));
copyFileManual(join(ASSETS, 'favicon.svg'), join(OUT, 'favicon.svg'));

// 2. 逐项目处理
const errors = [];
const enriched = [];
for (const p of PROJECTS) {
  const srcDir = join(SRC, p.dir);
  const indexFile = join(srcDir, 'index.html');
  const sd = statSync(srcDir, { throwIfNoEntry: false });
  if (!sd?.isDirectory()) { errors.push(`${p.dir}: 目录不存在`); continue; }
  if (!statSync(indexFile, { throwIfNoEntry: false })?.isFile()) { errors.push(`${p.dir}: 缺 index.html`); continue; }
  const coverFile = join(srcDir, p.cover);
  const size = pngSize(coverFile);
  if (!size) errors.push(`${p.dir}: 封面 ${p.cover} 缺失或不是 PNG`);
  copyProject(srcDir, join(OUT, p.dir));
  enriched.push({
    ...p,
    coverSize: size,
    coverBytes: fileSize(coverFile),
    links: remoteLinks(p),
    url: `${BASE_HREF}${p.dir}/`,
    detailUrl: `${BASE_HREF}p/${p.dir}.html`,
  });
}

// 3. 生成页面
mkdirSync(join(OUT, 'p'), { recursive: true });
writeFileSync(join(OUT, 'index.html'), renderHome(enriched, { buildTime, base: BASE_HREF }));
for (const p of enriched) {
  writeFileSync(join(OUT, 'p', `${p.dir}.html`), renderDetail(p, enriched, { buildTime, base: BASE_HREF + '../' }));
}
writeFileSync(join(OUT, 'p', '404.html'), renderNotFound(enriched, { base: BASE_HREF + '../' }));
writeFileSync(join(OUT, 'registry.json'), JSON.stringify({
  buildTime,
  bases: { github: GITHUB_BASE, gitcode: GITCODE_BASE, gitee: GITEE_BASE },
  projects: enriched.map((p) => ({
    dir: p.dir, week: p.week, order: p.order, title: p.title, latin: p.latin,
    type: p.type, blurb: p.blurb, stack: p.stack, cover: p.cover, coverSize: p.coverSize,
    stats: p.stats, links: p.links, url: p.url, detailUrl: p.detailUrl,
  })),
}, null, 2));

const ms = Date.now() - start;
console.log(`built ${enriched.length}/${PROJECTS.length} projects → ${OUT} in ${ms}ms`);
if (errors.length) {
  console.log('ERRORS:');
  for (const e of errors) console.log('  ' + e);
  process.exit(1);
}
console.log('OK');
