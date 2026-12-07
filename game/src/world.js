// 《旧钟表铺》的世界：一个小状态机。
// 画面只有一幕，全部玩法都在“点座钟 / 点抽屉 / 点猫”这三个热点和两件物品上。
// 流程是按故事来的，不是把东西胡乱组合：
//   抽屉拿钥匙 → 钥匙开座钟 → 钟里找到齿轮 → 装上齿轮 → 上弦 → 钟重新走起来。
// 每一步钟表匠都会记得你做到哪了，说的话不一样；用错东西只给一句温和的提示，不会卡死。

import { ITEMS, LINES } from './config.js';

/** 步骤：0 缺钥匙，1 有钥匙，2 钟已开、齿轮在手，3 齿轮已装、待上弦，4 赢了。 */
export function createWorld() {
  return {
    screen: 'title', // title | play | win
    step: 0,
    drawerOpen: false,
    clockOpen: false,
    gearInstalled: false,
    clockRunning: false,
    inventory: [], // 最多两件：key、gear
    selected: null, // 当前选中的物品 id，或 null
    dialogue: { ...LINES.intro },
    clicks: 0,
    meowAt: -10, // 上次点猫的时间（秒），用来做猫的动画
    winAt: 0, // 赢得比赛的时间（秒）
    time: 0, // 场景里的时间（秒），只驱动动画
  };
}

export function resetWorld(world) {
  const fresh = createWorld();
  Object.assign(world, fresh);
}

/** 从标题画面进入游戏，钟表匠说出开场白。 */
export function startGame(world) {
  world.screen = 'play';
  world.step = 0;
  world.dialogue = { ...LINES.intro };
}

/** 钟表匠在当前这一步会说的话（点他本人时用）。 */
export function makerLine(step) {
  if (step === 0) return { ...LINES.intro };
  if (step === 1) return { ...LINES.keyFound };
  if (step === 2) return { ...LINES.clockOpened };
  if (step === 3) return { ...LINES.gearInstalled };
  return { ...LINES.makerIdle };
}

/** 点工作台的抽屉。 */
function clickDrawer(world) {
  if (world.step === 0) {
    world.drawerOpen = true;
    world.inventory.push(ITEMS.key.id);
    world.step = 1;
    world.dialogue = { ...LINES.keyFound };
    return 'key';
  }
  world.dialogue = { ...LINES.drawerEmpty };
  return 'empty';
}

/** 点座钟：开锁 / 装齿轮 / 上弦，视当前步骤而定。 */
function clickClock(world) {
  if (world.step === 0) {
    world.dialogue = { ...LINES.clockLocked };
    return 'locked';
  }
  if (world.step === 1) {
    if (world.selected === ITEMS.gear.id) {
      world.dialogue = { ...LINES.wrongGear };
      return 'wrong';
    }
    world.clockOpen = true;
    world.inventory.push(ITEMS.gear.id);
    world.step = 2;
    world.selected = null;
    world.dialogue = { ...LINES.clockOpened };
    return 'opened';
  }
  if (world.step === 2) {
    if (world.selected === ITEMS.key.id) {
      world.dialogue = { ...LINES.wrongKey };
      return 'wrong';
    }
    world.gearInstalled = true;
    world.inventory = world.inventory.filter((id) => id !== ITEMS.gear.id);
    world.step = 3;
    world.selected = null;
    world.dialogue = { ...LINES.gearInstalled };
    return 'installed';
  }
  if (world.step === 3) {
    if (world.selected === ITEMS.key.id) {
      world.dialogue = { ...LINES.wrongKey };
      return 'wrong';
    }
    world.clockRunning = true;
    world.step = 4;
    world.screen = 'win';
    world.winAt = world.time;
    world.selected = null;
    world.dialogue = { ...LINES.win };
    return 'win';
  }
  return 'done';
}

/** 点窗台上的猫：按当前步骤给一句提示。 */
function clickCat(world) {
  world.meowAt = world.time;
  world.dialogue = { ...LINES.cat[Math.min(world.step, LINES.cat.length - 1)] };
  return 'hint';
}

/**
 * 点一个热点（座钟 / 抽屉 / 猫）。
 * 如果手里正选着一件物品，就先试着把这件物品用在这个热点上；
 * 用错了只给一句提示，不扣任何东西。
 * 返回这一步发生了什么（key / opened / installed / win / locked / empty / hint / wrong），
 * 测试和截图都靠这个返回值认路。
 */
export function clickHotspot(world, id) {
  if (world.screen !== 'play') return 'idle';
  world.clicks += 1;
  if (id === 'drawer') {
    if (world.selected === ITEMS.key.id || world.selected === ITEMS.gear.id) {
      world.dialogue = world.selected === ITEMS.key.id ? { ...LINES.wrongKey } : { ...LINES.wrongGear };
      return 'wrong';
    }
    return clickDrawer(world);
  }
  if (id === 'clock') return clickClock(world);
  if (id === 'cat') return clickCat(world);
  return 'idle';
}

/** 点物品栏里的一件物品：选中它，再点一次取消选中。 */
export function clickInventory(world, itemId) {
  if (world.screen !== 'play') return null;
  if (!world.inventory.includes(itemId)) return world.selected;
  world.selected = world.selected === itemId ? null : itemId;
  return world.selected;
}

/** 点钟表匠本人：他按当前进度说一句话。 */
export function clickMaker(world) {
  if (world.screen !== 'play') return 'idle';
  world.clicks += 1;
  world.dialogue = makerLine(world.step);
  return 'talk';
}

/** 赢了之后点“再玩一次”：回到一张新开的铺子。 */
export function restartGame(world) {
  resetWorld(world);
  startGame(world);
}

/** 当前这一步该干什么（给无障碍状态行和截图说明用）。 */
export function currentHint(world) {
  if (world.step === 0) return '抽屉里也许有钥匙';
  if (world.step === 1) return '用钥匙打开座钟';
  if (world.step === 2) return '把齿轮装回座钟里';
  if (world.step === 3) return '给座钟上弦';
  return '钟重新走起来了';
}

/** 摆钟的摆角：停着时不动，走起来后左右摇摆。 */
export function pendulumAngle(world) {
  if (!world.clockRunning) return 0;
  return Math.sin(world.time * 2.4) * 0.32;
}
