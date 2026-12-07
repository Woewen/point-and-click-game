// 《旧钟表铺》的入口：启动、主循环、截图摆拍。
// 正常玩时用 requestAnimationFrame 跑；带 ?shot=cover|play|wind|win 打开时，
// 就按 shots.js 把世界摆到那一步、画一帧、举起 window.__shotReady 的旗，
// 截图工具看到旗就拍照——拍到的每一帧都是游戏自己真的跑出来的样子。

import { FIELD } from './config.js';
import { createWorld, currentHint } from './world.js';
import { render } from './render.js';
import { handleClick, handleKey, handleMove } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const world = createWorld();
const ui = { hover: null, mouse: { x: 0, y: 0 } };

/** 画布铺满窗口，逻辑画面 1280x720 等比居中，留黑边。 */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}

/** 无障碍状态行：读屏器会念出当前目标和台词。 */
function announce() {
  if (!statusEl) return;
  const d = world.dialogue;
  statusEl.textContent = `${currentHint(world)}。${d.speaker}：${d.zh}`;
}

function frame(now) {
  world.time = now / 1000;
  render(ctx, world, ui.hover);
  announce();
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // 摆拍：固定时间画一帧，尘埃和摆锤的位置每次都一样。
  const staged = stageShot(shot, world);
  world.time = shot === 'win' ? world.time : 1.0;
  fitCanvas();
  render(ctx, world, null);
  announce();
  window.__shotReady = true;
  window.__shotScreen = staged.screen;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  canvas.addEventListener('mousemove', (e) => handleMove(world, ui, canvas, e.clientX, e.clientY));
  canvas.addEventListener('click', (e) => handleClick(world, ui, canvas, e.clientX, e.clientY));
  window.addEventListener('keydown', (e) => handleKey(world, e.key));
  announce();
  requestAnimationFrame(frame);
}
