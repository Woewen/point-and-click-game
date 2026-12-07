// 《旧钟表铺》—— make.fun“点按冒险游戏”悬赏的交卷程序（Node 22，只用标准库）。
// 游戏本身是 game/ 里的静态文件：一个黄昏的钟表匠铺子，全画在 canvas 上，
// 鼠标点座钟、抽屉和窗台上的猫，帮老钟表匠让停了三年的座钟重新走起来。
// 这个程序只干两件事：把 game/ 和 screenshots/ 原样拷到 /output，
// 再用 vendor/makefun-game.ts 写一份 /output/dossier.json（给评委看的摘要）。
// 截图在 screenshots/ 里，第一张按名字排是封面。
//
// 本地先跑一遍：mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// 评分的机器上 MAKEFUN_OUTPUT_DIR 就是 /output。

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// 评分器自己的上限（参考 kit 的 gate.json）：文字摘要最多 163840 字节；
// 截图最多 4 张、每张最多 256 KiB；game/ 最多 993 个文件、共 48 MiB、
// 每条路径最多 1000 字节。超了就交不上去，所以这里先按同样的数拦下来。
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier 只报它先撞上的那一条；下面把所有撞上的都列出来，
  // 这样本地跑一遍就能一次看全，不用改一次撞一次。
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- 下面是交卷被拒时打印的清单：把所有撞上限的地方一次列全 ----

/** 数一数 dir/game 里有多少文件、共多少字节、有没有超长的路径。 */
function gameTreeProblems(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const treeDir = join(dir, 'game');
  let tree: unknown;
  try {
    tree = lstatSync(treeDir);
  } catch {
    return ['dossier: game/ 不见了（它应该是静态文件的目录，index.html 在它根上）'];
  }
  if (!(tree as { isDirectory(): boolean }).isDirectory()) {
    return ['dossier: game/ 不是一个目录'];
  }
  const files: { path: string; bytes: number }[] = [];
  let entries = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? treeDir : join(treeDir, rel), { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel === '' ? '' : rel + '/'} 读不出来`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        found.push(`dossier cap: game/${path} 的路径有 ${n(Buffer.byteLength(path))} 字节（最多 ${n(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)}）`);
      }
      entries += 1;
      const st = lstatSync(join(treeDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) files.push({ path, bytes: st.size });
      else found.push(`dossier: game/${path} 不是普通文件（game/ 里只放普通文件和目录）`);
    }
  }
  if (entries > caps.game_max_files) {
    found.push(`dossier cap: game/ 里有 ${n(entries)} 个文件和目录（最多 ${n(caps.game_max_files)}）`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > caps.game_max_bytes) {
    found.push(`dossier cap: game/ 的文件共 ${n(total)} 字节（最多 ${n(caps.game_max_bytes)}）`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (index === undefined) found.push('dossier: game/index.html 不见了（浏览器打开的页面，在 game/ 的根上）');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html 有 ${n(index.bytes)} 字节（最多 ${n(INDEX_HTML_MAX_BYTES)}）`);
  return found;
}

/** 数一数 screenshots/：有没有、几张、每张多大、是不是 PNG 或 JPEG。 */
function screenshotProblems(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const shotsDir = join(dir, 'screenshots');
  let shots: string[] = [];
  try {
    if (!lstatSync(shotsDir).isDirectory()) return ['dossier: screenshots/ 不是一个目录（它放截图，第一张按名字排是封面）'];
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    return ['dossier: screenshots/ 不见了（它放截图，第一张按名字排是封面）'];
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (shots.length === 0) found.push('dossier: screenshots/ 里没有图（第一张按名字排是封面）');
  if (shots.length > maxShots) found.push(`dossier cap: screenshots/ 里有 ${n(shots.length)} 张图（最多 ${n(maxShots)}）`);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name} 的名字不合规（字母数字和 . _ -，1 到 128 个字符，不以 . 或 - 开头）`);
    }
    const bytes = lstatSync(path).size;
    if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} 有 ${n(bytes)} 字节（最多 ${n(maxShotBytes)}）`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} 既不是 PNG 也不是 JPEG（screenshots/ 里只放图片）`);
    }
  }
  return found;
}

/** buildDossier 拒绝时打印的全部原因，再加它自己先撞上的那一条。 */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = [...gameTreeProblems(dir, caps), ...screenshotProblems(dir, caps)];
  } catch {
    // 哪个文件半路没了：下面 buildDossier 自己的话还会指出来。
  }
  if (found.length === 0) return `main.ts: 没写出 dossier.json：${err.message}`;
  return [
    `main.ts: 没写出 dossier.json：buildDossier 拒了这次交卷（${found.length} 条原因）：`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier 先撞上的是：${err.message})`,
  ].join('\n');
}
