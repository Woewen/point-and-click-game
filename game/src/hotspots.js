// 三个热点：座钟、抽屉、猫。
// 负责两件事：鼠标落在哪个热点上（命中检测），以及热点平时怎么发光（脉冲）。

import { HOTSPOTS } from './config.js';

/** 点 (x, y) 是否落在矩形 r 里。 */
export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** 鼠标在哪个热点上（没有就是 null）。后定义的先判，免得重叠处抢错。 */
export function hotspotAt(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
    if (inRect(x, y, HOTSPOTS[i].rect)) return HOTSPOTS[i];
  }
  return null;
}

/** 热点光晕的亮度：随时间呼吸，0 到 1 之间。 */
export function glowPulse(time, phase) {
  return 0.45 + 0.35 * Math.sin(time * 2.2 + phase);
}

/** 每个热点自己的相位，免得三个光圈同步闪，看着死板。 */
export const GLOW_PHASE = { clock: 0, drawer: 2.1, cat: 4.2 };

/** 热点旁边的提示小标签（中文名）。 */
export function hotspotLabel(hotspot) {
  return hotspot ? hotspot.label : '';
}
