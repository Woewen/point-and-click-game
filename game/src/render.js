// 画画：整间铺子都是一笔一笔画在 canvas 上的，没有一张外来图片。
// 画面分三层：标题画面、游玩画面、胜利画面；游玩画面里再分场景、热点光晕、对话框、物品栏。

import { FIELD, FONT, FONT_UI, HOTSPOTS, LAYOUT, PALETTE, TITLE, WIN } from './config.js';
import { seededList } from './random.js';
import { GLOW_PHASE, glowPulse } from './hotspots.js';
import { currentDialogue, speakerLabel, wrapText } from './dialogue.js';
import { isSelected, slotRects } from './inventory.js';
import { pendulumAngle } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

/** 标题画面“点击开始”按钮的矩形（输入也要用它判点击）。 */
export const TITLE_BUTTON = { x: 520, y: 470, w: 240, h: 64 };
/** 胜利画面“再玩一次”按钮的矩形。 */
export const WIN_BUTTON = { x: 520, y: 500, w: 240, h: 60 };

/** 尘埃：24 粒，位置由种子定，飘得慢，截图里每次都一样。 */
const DUST = seededList(7, 24 * 3);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

/** 黄铜钥匙图标（画在物品栏格子里）。 */
export function drawKeyIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = PALETTE.brassLight;
  ctx.fillStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  circle(ctx, 0, 0, 9);
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0, 0, 3.5);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(8, -2.5, 26, 5);
  ctx.fillRect(28, 2.5, 5, 8);
  ctx.fillRect(34, 2.5, 5, 6);
  ctx.restore();
}

/** 齿轮图标：八个齿的圆盘，中间一个孔。 */
export function drawGearIcon(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 8; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillRect(-2.5, -r - 4, 5, 8);
    ctx.restore();
  }
  circle(ctx, 0, 0, r);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassLight;
  circle(ctx, 0, 0, r * 0.55);
  ctx.fill();
  ctx.fillStyle = PALETTE.panel;
  circle(ctx, 0, 0, r * 0.25);
  ctx.fill();
  ctx.restore();
}

/** 右边那扇窗：暮色天空、远处屋顶、窗框。 */
function drawWindow(ctx) {
  const w = LAYOUT.window;
  const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
  sky.addColorStop(0, PALETTE.duskTop);
  sky.addColorStop(0.55, PALETTE.duskMid);
  sky.addColorStop(1, PALETTE.duskBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(w.x, w.y, w.w, w.h);
  // 远处屋顶
  ctx.fillStyle = '#5a3350';
  ctx.beginPath();
  ctx.moveTo(w.x, w.y + w.h);
  ctx.lineTo(w.x + 60, w.y + 170);
  ctx.lineTo(w.x + 130, w.y + 210);
  ctx.lineTo(w.x + 200, w.y + 165);
  ctx.lineTo(w.x + w.w, w.y + 200);
  ctx.lineTo(w.x + w.w, w.y + w.h);
  ctx.closePath();
  ctx.fill();
  // 一弯新月
  ctx.fillStyle = '#f7ead0';
  circle(ctx, w.x + 210, w.y + 55, 16);
  ctx.fill();
  ctx.fillStyle = PALETTE.duskTop;
  circle(ctx, w.x + 216, w.y + 50, 14);
  ctx.fill();
  // 窗框
  ctx.strokeStyle = PALETTE.windowFrame;
  ctx.lineWidth = 10;
  ctx.strokeRect(w.x, w.y, w.w, w.h);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w.x + w.w / 2, w.y);
  ctx.lineTo(w.x + w.w / 2, w.y + w.h);
  ctx.moveTo(w.x, w.y + w.h / 2);
  ctx.lineTo(w.x + w.w, w.y + w.h / 2);
  ctx.stroke();
  // 窗台
  ctx.fillStyle = PALETTE.shelf;
  ctx.fillRect(LAYOUT.sill.x, LAYOUT.sill.y, LAYOUT.sill.w, LAYOUT.sill.h);
  // 暮光洒在地板上
  const spill = ctx.createLinearGradient(0, 500, 0, 560);
  spill.addColorStop(0, 'rgba(242,166,90,0.20)');
  spill.addColorStop(1, 'rgba(242,166,90,0)');
  ctx.fillStyle = spill;
  ctx.fillRect(980, 500, 275, 60);
}

/** 左墙三层架子，每层摆两三只小钟。 */
function drawShelves(ctx, time) {
  const s = LAYOUT.shelves;
  ctx.fillStyle = PALETTE.shelf;
  for (const y of s.rows) ctx.fillRect(s.x, y, s.w, 10);
  // 每层的小钟：圆脸 + 指针，时间各不相同
  const spots = [
    [52, 66, 16], [110, 66, 13], [150, 66, 11],
    [48, 170, 14], [105, 170, 17], [148, 170, 12],
    [55, 274, 12], [115, 274, 15],
  ];
  spots.forEach(([x, y, r], i) => {
    ctx.fillStyle = PALETTE.clockWoodDark;
    ctx.fillRect(x - r - 4, y - r - 4, (r + 4) * 2, (r + 4) * 2);
    ctx.fillStyle = PALETTE.clockFace;
    circle(ctx, x, y, r);
    ctx.fill();
    ctx.strokeStyle = PALETTE.iron;
    ctx.lineWidth = 1.5;
    const a = (i * 1.7 + 0.6) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a + 2.1) * r * 0.8, y + Math.sin(a + 2.1) * r * 0.8);
    ctx.stroke();
  });
  // 最下层一只小摆钟，摆会动
  ctx.fillStyle = PALETTE.clockWood;
  rr(ctx, 100, 330, 60, 86, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.clockFace;
  circle(ctx, 130, 352, 13);
  ctx.fill();
  const a = Math.sin(time * 2.0) * 0.3;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(130, 368);
  ctx.lineTo(130 + Math.sin(a) * 22, 368 + Math.cos(a) * 22);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  circle(ctx, 130 + Math.sin(a) * 22, 368 + Math.cos(a) * 22, 5);
  ctx.fill();
}

/** 落地座钟：木壳、钟面、摆、门（开 / 关）、里面的齿轮座。 */
function drawClock(ctx, world) {
  const c = LAYOUT.clock;
  const f = c.face;
  // 木壳
  ctx.fillStyle = PALETTE.clockWood;
  rr(ctx, c.x, c.y, c.w, c.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.clockWoodDark;
  ctx.lineWidth = 3;
  rr(ctx, c.x + 6, c.y + 6, c.w - 12, c.h - 12, 6);
  ctx.stroke();
  // 顶部小山花
  ctx.fillStyle = PALETTE.clockWoodDark;
  ctx.beginPath();
  ctx.moveTo(c.x - 6, c.y + 12);
  ctx.lineTo(c.x + c.w / 2, c.y - 14);
  ctx.lineTo(c.x + c.w + 6, c.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  circle(ctx, c.x + c.w / 2, c.y - 8, 5);
  ctx.fill();
  // 钟面
  ctx.fillStyle = PALETTE.clockFace;
  circle(ctx, f.x, f.y, f.r);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  circle(ctx, f.x, f.y, f.r);
  ctx.stroke();
  // 刻度
  ctx.fillStyle = PALETTE.iron;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('XII', f.x, f.y - f.r + 12);
  ctx.fillText('III', f.x + f.r - 12, f.y);
  ctx.fillText('VI', f.x, f.y + f.r - 12);
  ctx.fillText('IX', f.x - f.r + 12, f.y);
  // 指针：停在四点整；走起来后分针慢慢走
  const minute = world.clockRunning ? (world.time * 0.02) % (Math.PI * 2) : 0;
  const hour = (Math.PI * 2 * (4 / 12)) + minute / 12;
  ctx.strokeStyle = PALETTE.iron;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(f.x + Math.sin(hour) * f.r * 0.5, f.y - Math.cos(hour) * f.r * 0.5);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(f.x + Math.sin(minute) * f.r * 0.78, f.y - Math.cos(minute) * f.r * 0.78);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  circle(ctx, f.x, f.y, 4);
  ctx.fill();
  // 摆锤仓：门关着时是深色玻璃，门开着能看到里面
  const door = { x: c.x + 18, y: 240, w: c.w - 36, h: 300 };
  if (!world.clockOpen) {
    ctx.fillStyle = '#241a10';
    rr(ctx, door.x, door.y, door.w, door.h, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(201,162,39,0.12)';
    rr(ctx, door.x + 6, door.y + 6, door.w - 12, door.h - 12, 3);
    ctx.fill();
    // 锁孔
    ctx.fillStyle = PALETTE.brassLight;
    circle(ctx, c.x + c.w - 22, 400, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.panel;
    circle(ctx, c.x + c.w - 22, 400, 2);
    ctx.fill();
  } else {
    // 里面：黄铜机芯板
    ctx.fillStyle = '#3a2c17';
    rr(ctx, door.x, door.y, door.w, door.h, 4);
    ctx.fill();
    // 齿轮座：装好了画齿轮，没装画个空座
    if (world.gearInstalled || world.clockRunning) {
      drawGearIcon(ctx, door.x + door.w / 2, 330, 26);
    } else {
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      circle(ctx, door.x + door.w / 2, 330, 26);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // 敞开的门板（铰链在右边，向右旋开，不挡架子上的小钟）
    ctx.save();
    ctx.translate(door.x + door.w, door.y + door.h / 2);
    ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.clockWoodDark;
    ctx.fillRect(2, -door.h / 2, 56, door.h);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.strokeRect(2, -door.h / 2, 56, door.h);
    ctx.restore();
  }
  // 摆：停着不动，走起来左右摇
  const p = c.pendulum;
  const angle = pendulumAngle(world);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.sin(angle) * p.len, p.y + Math.cos(angle) * p.len);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  circle(ctx, p.x + Math.sin(angle) * p.len, p.y + Math.cos(angle) * p.len, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  circle(ctx, p.x + Math.sin(angle) * p.len, p.y + Math.cos(angle) * p.len, 16);
  ctx.stroke();
}

/** 工作台：台面、抽屉（拉开一点）、油壶、锤子、备用齿轮、杯子。 */
function drawBench(ctx, world) {
  const b = LAYOUT.bench;
  // 台面
  ctx.fillStyle = PALETTE.shelf;
  rr(ctx, b.x, b.y, b.w, 26, 4);
  ctx.fill();
  // 台腿
  ctx.fillStyle = PALETTE.clockWoodDark;
  ctx.fillRect(b.x + 12, b.y + 26, 16, b.h - 26);
  ctx.fillRect(b.x + b.w - 28, b.y + 26, 16, b.h - 26);
  // 抽屉：拉开时整个面板往下挪一点，露出里面的暗格
  const d = LAYOUT.drawer;
  const open = world.drawerOpen ? 14 : 0;
  ctx.fillStyle = '#1a120a';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = PALETTE.clockWood;
  rr(ctx, d.x, d.y + open, d.w, d.h, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.clockWoodDark;
  ctx.lineWidth = 2;
  rr(ctx, d.x + 5, d.y + open + 5, d.w - 10, d.h - 10, 3);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight;
  circle(ctx, d.x + d.w / 2, d.y + open + d.h / 2, 7);
  ctx.fill();
  // 台面上的东西：油壶、锤子、备用齿轮、杯子
  ctx.fillStyle = PALETTE.iron;
  ctx.fillRect(660, 398, 26, 32);
  ctx.fillRect(686, 404, 18, 8);
  ctx.fillStyle = '#8a6b3a';
  ctx.fillRect(730, 408, 34, 22);
  ctx.fillRect(730, 404, 34, 6);
  drawGearIcon(ctx, 790, 420, 12);
  ctx.fillStyle = '#7a4a3a';
  ctx.fillRect(600, 406, 22, 24);
  // 台面上的小螺丝
  ctx.fillStyle = PALETTE.brassLight;
  for (const [x, y] of [[560, 420], [575, 424], [568, 428]]) {
    circle(ctx, x, y, 2);
    ctx.fill();
  }
}

/** 老钟表匠：白胡子、围裙、站在工作台右端。 */
function drawMaker(ctx, world) {
  const m = LAYOUT.maker;
  const cx = m.x + m.w / 2;
  // 腿
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(cx - 34, 470, 26, 90);
  ctx.fillRect(cx + 8, 470, 26, 90);
  // 围裙
  ctx.fillStyle = PALETTE.apron;
  ctx.beginPath();
  ctx.moveTo(cx - 52, 310);
  ctx.lineTo(cx + 52, 310);
  ctx.lineTo(cx + 44, 480);
  ctx.lineTo(cx - 44, 480);
  ctx.closePath();
  ctx.fill();
  // 衬衫袖子
  ctx.fillStyle = PALETTE.shirt;
  ctx.fillRect(cx - 58, 300, 22, 120);
  ctx.fillRect(cx + 36, 300, 22, 120);
  // 手：一只搭在台面上
  ctx.fillStyle = PALETTE.skin;
  circle(ctx, cx - 47, 424, 11);
  ctx.fill();
  circle(ctx, cx + 47, 424, 11);
  ctx.fill();
  // 头
  ctx.fillStyle = PALETTE.skin;
  circle(ctx, cx, 232, 34);
  ctx.fill();
  // 白胡子
  ctx.fillStyle = PALETTE.beard;
  ctx.beginPath();
  ctx.moveTo(cx - 30, 240);
  ctx.quadraticCurveTo(cx - 26, 300, cx, 306);
  ctx.quadraticCurveTo(cx + 26, 300, cx + 30, 240);
  ctx.quadraticCurveTo(cx, 258, cx - 30, 240);
  ctx.closePath();
  ctx.fill();
  // 白头发 + 帽子
  ctx.fillStyle = PALETTE.beard;
  ctx.beginPath();
  ctx.arc(cx, 222, 34, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3a28';
  ctx.beginPath();
  ctx.moveTo(cx - 36, 212);
  ctx.quadraticCurveTo(cx, 186, cx + 36, 212);
  ctx.lineTo(cx + 30, 206);
  ctx.quadraticCurveTo(cx, 196, cx - 30, 206);
  ctx.closePath();
  ctx.fill();
  // 眉毛和眼睛
  ctx.strokeStyle = PALETTE.beard;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, 224);
  ctx.lineTo(cx - 8, 222);
  ctx.moveTo(cx + 8, 222);
  ctx.lineTo(cx + 20, 224);
  ctx.stroke();
  ctx.fillStyle = PALETTE.iron;
  circle(ctx, cx - 13, 232, 2.5);
  ctx.fill();
  circle(ctx, cx + 13, 232, 2.5);
  ctx.fill();
  // 微笑
  ctx.strokeStyle = '#8a6b4a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, 252, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // 围裙口袋里别着一把小螺丝刀
  ctx.strokeStyle = PALETTE.brassLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 18, 360);
  ctx.lineTo(cx + 18, 392);
  ctx.stroke();
}

/** 窗台上的猫：蜷着，尾巴尖会轻轻摆；刚被点过就“喵”一声。 */
function drawCat(ctx, world) {
  const c = LAYOUT.cat;
  const cx = c.x + 55;
  const cy = c.y + 30;
  const flick = Math.sin(world.time * 1.6) * 0.25;
  // 尾巴
  ctx.strokeStyle = PALETTE.catDark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 48, cy + 8);
  ctx.quadraticCurveTo(cx + 78, cy + 2 + flick * 20, cx + 72, cy - 22 + flick * 14);
  ctx.stroke();
  // 身子（蜷成一团）
  ctx.fillStyle = PALETTE.cat;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 52, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // 条纹
  ctx.strokeStyle = PALETTE.catDark;
  ctx.lineWidth = 3;
  for (const dx of [-30, -12, 6, 24]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 20);
    ctx.lineTo(cx + dx, cy - 8);
    ctx.stroke();
  }
  // 头
  ctx.fillStyle = PALETTE.cat;
  circle(ctx, cx - 44, cy - 8, 20);
  ctx.fill();
  // 耳朵
  ctx.beginPath();
  ctx.moveTo(cx - 60, cy - 20);
  ctx.lineTo(cx - 56, cy - 36);
  ctx.lineTo(cx - 46, cy - 22);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 38, cy - 24);
  ctx.lineTo(cx - 32, cy - 38);
  ctx.lineTo(cx - 26, cy - 22);
  ctx.closePath();
  ctx.fill();
  // 眯着的眼睛
  ctx.strokeStyle = PALETTE.iron;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 52, cy - 10);
  ctx.lineTo(cx - 44, cy - 10);
  ctx.moveTo(cx - 36, cy - 10);
  ctx.lineTo(cx - 28, cy - 10);
  ctx.stroke();
  // 刚被点过：冒一个“喵”
  if (world.time - world.meowAt < 1.2) {
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('喵', cx - 70, cy - 44);
  }
}

/** 飘着的尘埃：暖金色的小点，慢慢往下飘。 */
function drawDust(ctx, time) {
  ctx.fillStyle = 'rgba(255,215,106,0.35)';
  for (let i = 0; i < 24; i += 1) {
    const bx = DUST[i * 3] * FIELD.width;
    const by = DUST[i * 3 + 1] * 480;
    const r = 1 + DUST[i * 3 + 2] * 2;
    const y = (by + time * (6 + DUST[i * 3 + 2] * 10)) % 500;
    circle(ctx, bx, y, r);
    ctx.fill();
  }
}

/** 热点光晕：金色呼吸边框；悬停的那个更亮，还挂一个小名牌。 */
function drawHotspots(ctx, world, hover) {
  for (const h of HOTSPOTS) {
    const phase = { clock: 0, drawer: 2.1, cat: 4.2 }[h.id] ?? 0;
    const pulse = glowPulse(world.time, phase);
    const isHover = hover && hover.id === h.id;
    ctx.save();
    ctx.strokeStyle = `rgba(255,215,106,${isHover ? 0.95 : pulse * 0.7})`;
    ctx.lineWidth = isHover ? 4 : 2.5;
    rr(ctx, h.rect.x - 4, h.rect.y - 4, h.rect.w + 8, h.rect.h + 8, 10);
    ctx.stroke();
    ctx.restore();
    if (isHover) {
      ctx.font = `14px ${FONT_UI}`;
      const label = `${h.label} · ${h.hint}`;
      const w = ctx.measureText(label).width + 20;
      const x = Math.min(Math.max(h.rect.x, 8), FIELD.width - w - 8);
      ctx.fillStyle = 'rgba(30,21,12,0.92)';
      rr(ctx, x, h.rect.y - 34, w, 26, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + 10, h.rect.y - 21);
    }
  }
}

/** 对话框：说话人 + 中文大字 + 英文小字。 */
function drawDialogue(ctx, world) {
  const box = LAYOUT.dialogue;
  const d = currentDialogue(world);
  ctx.fillStyle = 'rgba(30,21,12,0.94)';
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(speakerLabel(d), box.x + 18, box.y + 24);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `21px ${FONT}`;
  const zhLines = wrapText(ctx, d.zh, box.w - 36);
  zhLines.forEach((line, i) => ctx.fillText(line, box.x + 18, box.y + 50 + i * 22));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `italic 13px ${FONT_UI}`;
  const enLines = wrapText(ctx, d.en, box.w - 36);
  enLines.forEach((line, i) => ctx.fillText(line, box.x + 18, box.y + 52 + zhLines.length * 22 + i * 15));
}

/** 物品栏：左面写“物品”，后面两个格子，选中的描金边。 */
function drawInventory(ctx, world) {
  const bar = LAYOUT.inventory;
  ctx.fillStyle = 'rgba(30,21,12,0.94)';
  rr(ctx, bar.x, bar.y, bar.w, bar.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, bar.x, bar.y, bar.w, bar.h, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('物品', bar.x + 16, bar.y + bar.h / 2);
  const slots = slotRects();
  for (const slot of slots) {
    const held = world.inventory.includes(slot.item);
    const selected = isSelected(world, slot.item);
    ctx.fillStyle = held ? '#3a2c17' : 'rgba(255,255,255,0.04)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.glow : 'rgba(255,215,106,0.25)';
    ctx.lineWidth = selected ? 3 : 1.5;
    if (!held) ctx.setLineDash([4, 4]);
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    if (held) {
      if (slot.item === 'key') drawKeyIcon(ctx, slot.x + 23, slot.y + 23, 0.9);
      else drawGearIcon(ctx, slot.x + 23, slot.y + 23, 13);
    }
  }
  // 格子右边写一句当前目标
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'left';
  const hint = world.step >= 4 ? '钟重新走起来了' : ['抽屉里也许有钥匙', '用钥匙打开座钟', '把齿轮装回座钟里', '给座钟上弦'][world.step];
  ctx.fillText(`目标：${hint}`, bar.x + 150, bar.y + bar.h / 2);
}

/** 游玩画面：整间铺子 + 热点 + 对话框 + 物品栏。 */
function drawPlay(ctx, world, hover) {
  // 墙
  const wall = ctx.createLinearGradient(0, 0, 0, FIELD.sceneBottom);
  wall.addColorStop(0, PALETTE.wall);
  wall.addColorStop(1, PALETTE.wallDark);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, FIELD.width, FIELD.sceneBottom);
  // 地板
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, 500, FIELD.width, 60);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 2;
  for (let x = 0; x < FIELD.width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 500);
    ctx.lineTo(x - 30, 560);
    ctx.stroke();
  }
  drawWindow(ctx);
  drawShelves(ctx, world.time);
  drawClock(ctx, world);
  drawBench(ctx, world);
  drawMaker(ctx, world);
  drawCat(ctx, world);
  drawDust(ctx, world.time);
  drawHotspots(ctx, world, hover);
  drawDialogue(ctx, world);
  drawInventory(ctx, world);
}

/** 标题画面：铺子暗下来，中间一块牌子写店名。 */
function drawTitle(ctx, world) {
  drawPlay(ctx, world, null);
  ctx.fillStyle = 'rgba(20,12,6,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(36,26,16,0.96)';
  rr(ctx, 340, 150, 600, 360, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, 340, 150, 600, 360, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.win;
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText(TITLE.name, FIELD.width / 2, 260);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `italic 22px ${FONT_UI}`;
  ctx.fillText(TITLE.sub, FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `19px ${FONT}`;
  ctx.fillText(TITLE.hint, FIELD.width / 2, 360);
  // 开始按钮
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, TITLE_BUTTON.x, TITLE_BUTTON.y, TITLE_BUTTON.w, TITLE_BUTTON.h, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(TITLE.start, FIELD.width / 2, TITLE_BUTTON.y + 42);
}

/** 胜利画面：钟在走，飘着“铛”，中间一块牌子报喜。 */
function drawWin(ctx, world) {
  drawPlay(ctx, world, null);
  // 铛铛声：三个字从钟面往上飘
  const since = world.time - world.winAt;
  ctx.textAlign = 'center';
  ctx.font = `bold 30px ${FONT}`;
  for (let i = 0; i < 3; i += 1) {
    const t = ((since * 0.5 + i / 3) % 1);
    const y = 180 - t * 120;
    ctx.fillStyle = `rgba(255,215,106,${1 - t})`;
    ctx.fillText('铛', 275 + (i - 1) * 46, y);
  }
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(36,26,16,0.96)';
  rr(ctx, 340, 170, 600, 340, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, 340, 170, 600, 340, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.win;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(WIN.title, FIELD.width / 2, 270);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `italic 20px ${FONT_UI}`;
  ctx.fillText(WIN.sub, FIELD.width / 2, 310);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`用了 ${world.clicks} 次点击`, FIELD.width / 2, 360);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('老钟表匠笑着说：三年了，它又走起来了。', FIELD.width / 2, 400);
  ctx.fillStyle = PALETTE.brass;
  rr(ctx, WIN_BUTTON.x, WIN_BUTTON.y, WIN_BUTTON.w, WIN_BUTTON.h, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.panel;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText(WIN.again, FIELD.width / 2, WIN_BUTTON.y + 40);
}

/** 画当前这一帧：按 screen 选标题 / 游玩 / 胜利。 */
export function render(ctx, world, hover) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_WIN) drawWin(ctx, world);
  else drawPlay(ctx, world, hover);
  ctx.restore();
}
