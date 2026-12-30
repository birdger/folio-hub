/**
 * src/registry.js — 项目注册表（12 个项目的元数据，纯数据 + 纯函数）
 * 每个项目：目录、标题、周次、类型、一句话、工具栈、入口、封面、远端链接、统计、导航。
 */

export const GITHUB_BASE = 'https://github.com/birdger';
export const GITCODE_BASE = 'https://gitcode.com/OuGod';
export const GITEE_BASE = 'https://gitee.com/o19924772723';

export const PROJECTS = [
  {
    dir: 'warm-2048', week: 1, order: 1,
    title: 'Warm 2048', latin: 'warm-2048',
    type: '单文件小游戏',
    blurb: '自研 2048，逻辑层与渲染层分离：棋盘是 4×4 的纯数据，移动、合并、得分都是纯函数，支持撤销。',
    stack: ['Canvas 2D', 'node --test', '键盘'],
    cover: 'qa-shots/verify/01-start.png',
    testCmd: 'node --test tools/*.test.mjs',
    serve: { port: 4180, path: '' },
    stats: { tests: '33/33', headless: '27/27' },
  },
  {
    dir: 'arcade-ghosts', week: 1, order: 2,
    title: 'Arcade Ghosts', latin: 'arcade-ghosts',
    type: '街机游戏（AI 状态机）',
    blurb: 'Pac-Man 式幽灵 AI：Chase / Scatter / Frightened / Eaten 四态机，地图数据与寻路逻辑分离。',
    stack: ['Canvas 2D', '状态机', '寻路'],
    cover: 'qa-shots/verify/01-start.png',
    testCmd: 'node --test tools/*.test.mjs',
    serve: { port: 4181, path: '' },
    stats: { tests: '44/44', headless: '44/44' },
  },
  {
    dir: 'flappy-physics', week: 1, order: 3,
    title: 'Flappy Physics', latin: 'flappy-physics',
    type: '物理调参游戏',
    blurb: '把 Flappy Bird 的手感拆成可调参数：重力、推力、间隙、速度。每个参数都能实时拖，立刻知道「手感」从哪来。',
    stack: ['Canvas 2D', '实时面板', '物理'],
    cover: 'qa-shots/verify/01-ready.png',
    testCmd: 'node --test tools/*.test.mjs',
    serve: { port: 4182, path: '' },
    stats: { tests: '29/29', headless: '20/20' },
  },
  {
    dir: 'covid-atlas', week: 2, order: 4,
    title: 'COVID Atlas', latin: 'covid-atlas',
    type: '数据可视化（真实数据）',
    blurb: '真实 CSV → 折线 + 地图双视图，含时间轴播放。数据获取、解析、渲染三层分离。',
    stack: ['Canvas 2D', '真实 CSV', '双视图'],
    cover: 'qa-shots/verify/01-地图与折线.png',
    testCmd: 'node --test tools/*.test.mjs',
    serve: { port: 4183, path: '' },
    stats: { tests: '52/52', headless: '46/46' },
  },
  {
    dir: 'generative-art', week: 3, order: 5,
    title: 'Generative Art', latin: 'generative-art',
    type: '创意编码 / 生成艺术',
    blurb: '三个原创 sketch：流场、粒子字、分形。132 条数学真值断言，完全离线。',
    stack: ['Canvas 2D', 'p5 风格', '流场 / 分形'],
    cover: 'qa-shots/verify/01-流场.png',
    testCmd: 'node --test tools/*.test.mjs',
    serve: { port: 4185, path: '' },
    stats: { tests: '132 断言', headless: '52/52' },
  },
  {
    dir: 'music-visualization', week: 4, order: 6,
    title: 'Music Visualization', latin: 'music-visualization',
    type: '音乐可视化',
    blurb: 'Web Audio 频谱 + 粒子响应，5 种模式。DSP 是纯函数，可以喂合成的正弦 / 噪声直接单测。',
    stack: ['Web Audio', 'DSP 纯函数', '5 模式'],
    cover: 'qa-shots/mode-circular-bars.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4184, path: '' },
    stats: { tests: '11/11', headless: '5 模式 0 错' },
  },
  {
    dir: 'particle-sim', week: 5, order: 7,
    title: 'Particle Sim', latin: 'particle-sim',
    type: '粒子 / 流体模拟',
    blurb: 'WebGL 粒子系统 + 力场交互：鼠标引力 / 斥力，5 种发射模式，零 GC 热循环。',
    stack: ['WebGL2', '零 GC', '力场'],
    cover: 'qa-shots/mode-flow.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4187, path: '' },
    stats: { tests: '7/7', headless: '5 模式 0 错 · 58–60fps' },
  },
  {
    dir: 'shader-lab', week: 6, order: 8,
    title: 'Shader Lab', latin: 'shader-lab',
    type: 'GLSL Shader 特效',
    blurb: '5 个滤镜（CRT / 夜视 / 热成像 / 噪点 / 故障风）可叠加到任意 canvas。像素断言全过。',
    stack: ['WebGL2', 'GLSL', '滤镜叠加'],
    cover: 'qa-shots/fx-crt.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4186, path: '' },
    stats: { tests: '7/7', headless: '8 场景 0 错' },
  },
  {
    dir: 'geo-globe', week: 7, order: 9,
    title: 'Geo Globe', latin: 'geo-globe',
    type: '地理数据可视化',
    blurb: '3D 地球：自然地球海岸线 + 243 城 + 昼夜 + 大圆航线。手写 WebGL2，支持墨卡托切换。',
    stack: ['WebGL2', '地理数据', '昼夜'],
    cover: 'qa-shots/fx-atlantic.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4188, path: '' },
    stats: { tests: '11/11', headless: '14 场景 0 错 · 56fps' },
  },
  {
    dir: 'ember-run', week: 8, order: 10,
    title: 'Ember Run', latin: 'ember-run',
    type: '3D 游戏',
    blurb: '三车道 3D 跑酷：手写 WebGL2 + ECS 内核，固定步长 1/120s，同种子两局 PNG 字节一致。',
    stack: ['WebGL2', 'ECS', '确定性仿真'],
    cover: 'qa-shots/fx-run-auto.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4190, path: '' },
    stats: { tests: '16/16', headless: '49/49 · 56fps' },
  },
  {
    dir: 'procedural-world', week: 9, order: 11,
    title: 'Seedscape', latin: 'procedural-world',
    type: '程序化生成',
    blurb: '一颗整数种子算出整片世界：海陆、山脊、群系、16 只飞虫。分块 LOD 81 块 32960 面。',
    stack: ['WebGL2', '噪声', 'LOD 分块'],
    cover: 'qa-shots/fx-valley.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4192, path: '' },
    stats: { tests: '24/24', headless: '58/58 · 144fps' },
  },
  {
    dir: 'pixel-atelier', week: 10, order: 12,
    title: 'Pixel Atelier', latin: 'pixel-atelier',
    type: '创意工具',
    blurb: '像素画编辑器：32²/64² 画布、多图层、差量 undo/redo、自研 PNG 编码导出。',
    stack: ['Canvas 2D', '图层', 'undo/redo'],
    cover: 'qa-shots/fx-seed.png',
    testCmd: 'node --test tools/core.test.mjs',
    serve: { port: 4194, path: '' },
    stats: { tests: '16/16', headless: '32/32' },
  },
];

/** 按 order 排序的导航列表（返回新数组，不改原表） */
export function navOrder(projects = PROJECTS) {
  return projects.slice().sort((a, b) => a.order - b.order);
}

/** 按周分组的列表：{week: [projects...]}，组内按 order */
export function byWeek(projects = PROJECTS) {
  const m = new Map();
  for (const p of navOrder(projects)) {
    if (!m.has(p.week)) m.set(p.week, []);
    m.get(p.week).push(p);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]);
}

/** 远端链接 */
export function remoteLinks(p) {
  return {
    github: `${GITHUB_BASE}/${p.dir}`,
    gitcode: `${GITCODE_BASE}/${p.dir}`,
    gitee: `${GITEE_BASE}/${p.dir}`,
  };
}
