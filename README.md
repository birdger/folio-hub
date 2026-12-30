# Folio Hub · 作品集门户

> 第 11 周 · 综合实战
> 把前 10 周、12 个项目拼成一个统一门户。**门户本身也是一个工程产物**：一个 Node 构建脚本扫描每个项目的元数据，生成静态站点——不是手写 HTML。
> 暖色编辑风（深褐玻璃 + 琥珀强调 + 衬线标题），零依赖。

![home](qa-shots/page-home.png)

## 立即运行

```bash
# 1) 构建（扫描 ../ 下的 12 个项目 → public/）
node tools/build.mjs --src .. --out public

# 2) 起本地服务（默认 4196，serve public/）
node tools/serve.mjs 4196
# 3) 打开 http://127.0.0.1:4196/

# 内核单测（不启动服务器：registry / 模板 / 构建产物 / 幂等）
node --test tools/core.test.mjs        # 或 npm test

# 无头取证（Puppeteer + 系统 Edge，74 条断言）
node tools/shot.mjs http://127.0.0.1:4196   # 或 npm run shot
```

环境：Node ≥ 18；浏览器无特殊要求（门户是纯静态 HTML/CSS/JS）。零第三方依赖。

## 这个门户做了什么

### 1) 元数据驱动，不是手写 HTML

`src/registry.js` 登记 12 个项目的全部信息：目录、周次、类型、一句话介绍、技术栈、入口、封面、测试命令、运行端口、远端三链接、单测统计。
`tools/build.mjs` 读这份注册表，做四件事：

1. **校验**：每个项目的 `index.html` 和封面 PNG 真实存在（封面尺寸从 PNG 头解析，不依赖任何库）。
2. **复制**：把每个项目的静态文件复制到 `public/<dir>/`，排除 `.git` / `node_modules` / `tools` / `*.log` / `qa-shots/raw-*` / `qa-shots/page-*`。
3. **渲染**：用 `tools/templates.js` 的纯函数生成 `index.html`（首页）+ `p/<dir>.html`（12 个详情页）+ `p/404.html`。
4. **产出 `registry.json`**：同一份元数据，运行时客户端也能读。

**幂等**：`--fixed-time` 固定时间戳后，重复构建字节级一致（单测里有断言）。

### 2) 首页

- Hero：标题 + 四个统计块（12 项目 / 3 种渲染后端 / 300+ 断言 / 3 端同步）。
- 按周分组浏览（第 1 周 3 件 → 第 10 周 1 件），每组一个网格。
- 「全部作品」网格：12 张卡片，每张含封面（懒加载）、周次角标、类型、一句话、技术栈标签、单测统计。
- 卡片点击进入动画（IntersectionObserver 交错淡入）。

### 3) 详情页

- 面包屑 + 标题 + 类型 + 一句话 + 技术栈 + **三端源码链接**（GitHub / GitCode / Gitee）+ 验证块（单测命令 / 测试数 / 无头实拍）。
- **内嵌 iframe**：直接在门户里运行项目（`allow="autoplay; microphone; fullscreen; gamepad; clipboard-*"`），带仿浏览器窗口的标题栏和「新窗口打开」。
- prev / next 循环导航。

### 4) 可复现

`registry.json` 是构建的副产品，也是单测和无头取证的输入——「页面上显示的」和「元数据里登记的」必须一致，否则测试不过。

## 12 个项目

| 周 | 项目 | 类型 | 技术 |
| --- | --- | --- | --- |
| 1 | Warm 2048 | 单文件小游戏 | Canvas 2D · node --test · 键盘 |
| 1 | Arcade Ghosts | 街机游戏（AI 状态机） | Canvas 2D · 状态机 · 寻路 |
| 1 | Flappy Physics | 物理调参游戏 | Canvas 2D · 实时面板 · 物理 |
| 2 | COVID Atlas | 数据可视化 | Canvas 2D · 真实 CSV · 双视图 |
| 3 | Generative Art | 生成艺术 | Canvas 2D · 流场 / 分形 |
| 4 | Music Visualization | 音乐可视化 | Web Audio · DSP 纯函数 · 5 模式 |
| 5 | Particle Sim | 粒子模拟 | WebGL2 · 零 GC · 力场 |
| 6 | Shader Lab | GLSL 特效 | WebGL2 · GLSL · 滤镜叠加 |
| 7 | Geo Globe | 地理可视化 | WebGL2 · 地理数据 · 昼夜 |
| 8 | Ember Run | 3D 游戏 | WebGL2 · ECS · 确定性仿真 |
| 9 | Seedscape | 程序化生成 | WebGL2 · 噪声 · LOD 分块 |
| 10 | Pixel Atelier | 创意工具 | Canvas 2D · 图层 · undo/redo |

## 验收：真的跑过什么

**内核单测 15 / 15 通过**（`node --test tools/core.test.mjs`，约 1.1s）：

- registry：12 个项目字段齐全、order 1..12 连续唯一、week 单调、byWeek 分组正确。
- registry 指向真实文件：每个项目的 `index.html` / 封面 / `tools/*.test.mjs` 都存在。
- 模板：`esc` 防注入、`renderHome` 含 24 卡片占位与全部标题/类型/链接、`renderDetail` 含 iframe/三链接/prev-next/验证块、注入攻击被转义、`renderNotFound` 给 6 张推荐卡。
- 构建产物：12 个项目目录 + `p/` 13 页 + `registry.json` + `assets`；排除 `node_modules`/`tools`/`.git`/`raw-*`；**幂等**（固定时间戳后两次构建 `index.html` 字节一致）；`registry.json` 与首页互相印证。

**无头实拍 74 / 74 条断言全过**（`node tools/shot.mjs`，1440×900，Edge 无头）：

| 项 | 实测 |
| --- | --- |
| 首页 | 24 张卡片、封面图 24/24 加载成功、Hero + 4 统计块、按周分组 10 组（W1 3 件 → W10 1 件） |
| 12 个详情页 | 标题正确、iframe src 指向项目、三端链接齐全、prev/next 2 个、验证块 ≥ 3、封面加载成功 |
| iframe 真实加载 | pixel-atelier / procedural-world / ember-run 三个项目的 iframe `contentDocument.readyState === 'complete'` 且 body 有内容 |
| 404 页 | 含 404 标题与 6 张推荐卡 |
| 真实点击 | 首页点击 pixel-atelier 卡片 → 跳转对应详情页 |
| 窄屏 390×844 | 无横向溢出、24 张卡片仍在 |
| console 错误 / 4xx-5xx / 失败请求 | 0 / 0 / 0 |

实际调试中修掉的问题（都写进了 `复刻笔记.md`）：

1. **`cpSync` 在 Windows 中文路径下让 Node 进程直接崩**（exit 127、无任何输出）——改用手动递归 `readdirSync` + `readFileSync`/`writeFileSync` 复制。
2. **`execFileSync` 第二次调用失败**（stdout/stderr 全空）——`stdio:'pipe'` 在 Windows 上句柄没释放，改用 `spawnSync` + `stdio:'ignore'`。
3. **封面图懒加载只加载了视口内的 5/24**——`loading="lazy"` 的图需要滚动触发；shot.mjs 里分段滚到底再等所有图 `naturalWidth > 0`。
4. **`curl -o /dev/null` 显示 0B 的假象**——那是 curl 对二进制的统计 bug，实际下载完整（`content-length` 和落盘文件都是真实大小）。

### 画面证据

| 文件 | 内容 |
| --- | --- |
| `qa-shots/page-home.png` | 首页（Hero + 卡片网格） |
| `qa-shots/page-detail.png` | 详情页（通用） |
| `qa-shots/page-detail-ember-run.png` | ember-run 详情（含 iframe） |
| `qa-shots/page-404.png` | 404 页 |
| `qa-shots/page-mobile.png` | 390×844 窄屏 |
| `qa-shots/report.json` | 74 条断言逐条结果 |

## 文件结构

```
folio-hub/
├── src/
│   ├── registry.js       12 个项目的元数据（纯数据 + 纯函数）
│   └── assets/
│       ├── style.css     暖色编辑风（门户皮肤）
│       ├── main.js       客户端增强（卡片进入动画、iframe 加载标记）
│       └── favicon.svg
├── tools/
│   ├── build.mjs         构建器：扫描 → 校验 → 复制 → 渲染 → registry.json
│   ├── templates.js      首页 / 详情 / 404 的 HTML 模板（纯函数）
│   ├── serve.mjs         零依赖静态服务器（默认 4196，serve public/）
│   ├── core.test.mjs     内核单测（15 条）
│   └── shot.mjs          无头取证（74 条断言）
├── public/               构建产物（不进 git，见 .gitignore）
├── qa-shots/             截图 + report.json
├── package.json / README.md / 复刻笔记.md / LICENSE (MIT) / .gitignore
```

## 已知取舍

- **详情页的 iframe 与主站同源**（都在 4196），所以脚本能访问 `contentDocument` 做加载验证；部署到 GitHub Pages 后依然同源（同一仓库的子路径），无需 CORS。
- **封面统一 16:10 裁切**（`object-fit: cover`），保证网格整齐，代价是部分截图上下被裁。
- **没有搜索 / 标签筛选**：12 个项目用「按周 + 全部」两个视图足够，不上客户端路由。
- **复制时排除了 `qa-shots/page-*`**（整页截图带 UI 皮肤，留在本地不上门户）和 `tools/`（测试与脚本不上门户）。
- **不构建子项目**：12 个项目本身都是纯静态（无打包步骤），直接复制 `index.html + css/ + js/` 即可运行；如果未来某个项目引入构建步骤，`build.mjs` 需要加「先构建再复制」的钩子。
