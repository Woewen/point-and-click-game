// 《旧钟表铺》——所有可调数字、颜色、布局与台词都集中在这里。
// 逻辑画面是固定的 1280x720，渲染器再缩放到窗口，所以下面没有一条规则依赖屏幕大小。
// 场景占 y 0-560，对话框占 y 572-648，物品栏占 y 658-712。

export const FIELD = { width: 1280, height: 720, sceneBottom: 560 };

/** 固定步长（秒）：无论显示器刷新率多少，每秒 60 次更新。 */
export const STEP = 1 / 60;

export const PALETTE = {
  wall: '#4a3423',
  wallDark: '#3a2818',
  floor: '#2e2013',
  floorLine: '#241809',
  duskTop: '#f2a65a',
  duskMid: '#d97b4f',
  duskBottom: '#7a4a6e',
  windowFrame: '#2a1c10',
  shelf: '#5a3d24',
  clockWood: '#5a3a1e',
  clockWoodDark: '#452a14',
  clockFace: '#f3e6c8',
  brass: '#c9a227',
  brassLight: '#e8c85a',
  iron: '#3d3d3d',
  apron: '#5b6b7a',
  shirt: '#d8cbb2',
  beard: '#e8e4da',
  skin: '#d9a77c',
  cat: '#c77b3f',
  catDark: '#9a5a28',
  glow: '#ffd76a',
  panel: '#241a10',
  panelEdge: '#6b4d2a',
  text: '#f3e6c8',
  muted: '#b89a6a',
  dialogue: '#1e150c',
  win: '#ffd76a',
};

export const FONT = '"Noto Serif CJK SC", "Noto Serif SC", "Songti SC", "SimSun", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** 场景里各件东西的位置（逻辑坐标）。 */
export const LAYOUT = {
  // 左墙三层架子
  shelves: { x: 24, y: 90, w: 150, h: 330, rows: [96, 200, 304] },
  // 落地座钟
  clock: { x: 205, y: 85, w: 140, h: 475, face: { x: 228, y: 108, r: 47 }, pendulum: { x: 275, y: 300, len: 150 } },
  // 工作台
  bench: { x: 420, y: 430, w: 400, h: 130 },
  drawer: { x: 470, y: 490, w: 150, h: 66 },
  // 钟表匠（站在工作台右端）
  maker: { x: 845, y: 185, w: 120, h: 375 },
  // 右侧窗与窗台上的猫
  window: { x: 990, y: 60, w: 265, h: 240 },
  sill: { x: 985, y: 300, w: 275, h: 14 },
  cat: { x: 1030, y: 262, w: 150, h: 52 },
  // 对话框与物品栏
  dialogue: { x: 40, y: 568, w: 1200, h: 84 },
  inventory: { x: 40, y: 660, w: 1200, h: 52 },
};

/** 三个热点：名字、命中矩形、平时显示的提示词。 */
export const HOTSPOTS = [
  { id: 'clock', label: '座钟', hint: '停了三年的座钟', rect: { x: 205, y: 85, w: 140, h: 475 } },
  { id: 'drawer', label: '抽屉', hint: '工作台的抽屉', rect: { x: 465, y: 485, w: 160, h: 76 } },
  { id: 'cat', label: '猫', hint: '窗台上的猫', rect: { x: 1020, y: 255, w: 175, h: 65 } },
];

/** 两个物品：id、名字、说明。 */
export const ITEMS = {
  key: { id: 'key', name: '黄铜钥匙', desc: '一把旧黄铜钥匙' },
  gear: { id: 'gear', name: '齿轮', desc: '座钟里掉出来的齿轮' },
};

/** 台词：每一步钟表匠会说的话，和猫在每一步给的提示。 */
export const LINES = {
  intro: { speaker: '老钟表匠', zh: '这座钟停了三年了，帮我让它重新走起来吧。', en: 'This clock has been stopped for three years. Help me make it tick again.' },
  keyFound: { speaker: '老钟表匠', zh: '钥匙找到了？好，快去开钟。', en: 'You found the key? Good — go open the clock.' },
  clockLocked: { speaker: '老钟表匠', zh: '锁着呢，得先找钥匙。', en: "It's locked. Find the key first." },
  clockOpened: { speaker: '老钟表匠', zh: '锁开了！钟壳里少了一个齿轮。', en: 'It opened! A gear is missing inside.' },
  gearInstalled: { speaker: '老钟表匠', zh: '齿轮装好了，就差上弦了。', en: 'Gear fitted. Now it just needs winding.' },
  drawerEmpty: { speaker: '老钟表匠', zh: '抽屉空了。', en: 'The drawer is empty.' },
  wrongKey: { speaker: '老钟表匠', zh: '钥匙不是这么用的。', en: "That's not what the key is for." },
  wrongGear: { speaker: '老钟表匠', zh: '齿轮不是放那里的。', en: "The gear doesn't go there." },
  makerIdle: { speaker: '老钟表匠', zh: '慢慢来，钟表这活急不得。', en: 'Take your time. Clockwork cannot be rushed.' },
  win: { speaker: '老钟表匠', zh: '走起来了！三年了，它又走起来了！', en: "It's ticking again! After three years!" },
  cat: [
    { speaker: '猫', zh: '喵……抽屉里有东西。', en: 'Mew... something is in the drawer.' },
    { speaker: '猫', zh: '喵……钥匙是开钟的。', en: 'Mew... the key opens the clock.' },
    { speaker: '猫', zh: '喵……把齿轮装回去。', en: 'Mew... put the gear back.' },
    { speaker: '猫', zh: '喵……转一转，上上弦。', en: 'Mew... give it a wind.' },
    { speaker: '猫', zh: '喵。', en: 'Mew.' },
  ],
};

export const TITLE = {
  name: '旧钟表铺',
  sub: 'The Old Clock Shop',
  start: '点击开始',
  hint: '用鼠标点一点：座钟、抽屉、窗台上的猫',
};

export const WIN = {
  title: '钟重新走起来了！',
  sub: 'The clock ticks again.',
  again: '再玩一次',
};
