// 物品栏：底下那条带子，两个格子，放黄铜钥匙和齿轮。
// 负责格子的位置、点中了哪个格子、哪件物品正被选中（选中了才能往热点上用）。

import { ITEMS, LAYOUT } from './config.js';

/** 两个格子的矩形（左格钥匙、右格齿轮）。 */
export function slotRects() {
  const bar = LAYOUT.inventory;
  const size = 46;
  const gap = 10;
  const y = bar.y + 4;
  return [
    { x: bar.x + 14, y, w: size, h: size, item: ITEMS.key.id },
    { x: bar.x + 14 + size + gap, y, w: size, h: size, item: ITEMS.gear.id },
  ];
}

/** 鼠标点中了哪个格子的物品（没点中、或格子是空的，就是 null）。 */
export function inventoryAt(world, x, y) {
  for (const slot of slotRects()) {
    if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) {
      return world.inventory.includes(slot.item) ? slot.item : null;
    }
  }
  return null;
}

/** 这件物品是不是正被选中（选中时格子描金边）。 */
export function isSelected(world, itemId) {
  return world.selected === itemId;
}

/** 物品栏里现在有几件东西（0、1 或 2）。 */
export function inventoryCount(world) {
  return world.inventory.length;
}
