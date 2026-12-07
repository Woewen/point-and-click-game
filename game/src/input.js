// 输入：鼠标移过来、点下去、键盘按下去，都在这里变成游戏里的动作。
// 画布在窗口里是等比缩放的，所以要先把屏幕坐标换算成 1280x720 的逻辑坐标。

import { FIELD, LAYOUT } from './config.js';
import { TITLE_BUTTON, WIN_BUTTON } from './render.js';
import { hotspotAt } from './hotspots.js';
import { inventoryAt } from './inventory.js';
import { clickHotspot, clickInventory, clickMaker, restartGame, startGame } from './world.js';

/** 屏幕坐标 → 逻辑坐标：按画布在窗口里的实际位置和缩放算。 */
export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const ox = (rect.width - FIELD.width * scale) / 2;
  const oy = (rect.height - FIELD.height * scale) / 2;
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

/** 点 (x, y) 是不是在钟表匠身上（他也能点，点他就说话）。 */
function makerAt(x, y) {
  const m = LAYOUT.maker;
  return x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h;
}

function inButton(x, y, b) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

/**
 * 鼠标移动：更新 ui.hover（悬停的热点），顺便改鼠标指针形状
 * （在热点上是手指，平时是箭头）。
 */
export function handleMove(world, ui, canvas, clientX, clientY) {
  const p = toLogical(canvas, clientX, clientY);
  ui.mouse = p;
  if (world.screen !== 'play') {
    ui.hover = null;
    canvas.style.cursor = 'default';
    return;
  }
  const hotspot = hotspotAt(p.x, p.y);
  const overMaker = !hotspot && makerAt(p.x, p.y);
  const overItem = !hotspot && !overMaker && inventoryAt(world, p.x, p.y) !== null;
  ui.hover = hotspot;
  canvas.style.cursor = hotspot || overMaker || overItem ? 'pointer' : 'default';
}

/**
 * 鼠标点击：按画面分发。
 * 标题画面点“开始”，胜利画面点“再玩一次”，游玩画面先判热点、再判钟表匠、最后判物品栏。
 * 返回一个短字符串，说明这次点击干了什么（测试用）。
 */
export function handleClick(world, ui, canvas, clientX, clientY) {
  const p = toLogical(canvas, clientX, clientY);
  if (world.screen === 'title') {
    if (inButton(p.x, p.y, TITLE_BUTTON)) {
      startGame(world);
      return 'start';
    }
    return 'idle';
  }
  if (world.screen === 'win') {
    if (inButton(p.x, p.y, WIN_BUTTON)) {
      restartGame(world);
      return 'restart';
    }
    return 'idle';
  }
  const hotspot = hotspotAt(p.x, p.y);
  if (hotspot) return clickHotspot(world, hotspot.id);
  if (makerAt(p.x, p.y)) return clickMaker(world);
  const item = inventoryAt(world, p.x, p.y);
  if (item) {
    clickInventory(world, item);
    return 'select';
  }
  return 'idle';
}

/** 键盘：回车或空格开始 / 再玩一次。 */
export function handleKey(world, key) {
  if (key !== 'Enter' && key !== ' ') return 'idle';
  if (world.screen === 'title') {
    startGame(world);
    return 'start';
  }
  if (world.screen === 'win') {
    restartGame(world);
    return 'restart';
  }
  return 'idle';
}
