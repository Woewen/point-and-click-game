// 截图摆拍：每一张都不是摆出来的假画面，而是真的按规则玩到那一步。
// cover 是中期（钥匙和齿轮都在物品栏里，钟开着，钟表匠正在说话）；
// play 是刚拿到钥匙；wind 是齿轮装好、就差上弦；win 是通关画面。
// 同一颗种子永远摆出同一帧。

import { SCREEN_PLAY, SCREEN_WIN } from './render.js';
import { clickHotspot, resetWorld, startGame } from './world.js';

/**
 * 把 world 摆到指定场景，返回要画的画面和要不要等摆锤动起来。
 * 名字不对就当 cover 处理。
 */
export function stageShot(name, world) {
  resetWorld(world);
  startGame(world);
  if (name === 'play') {
    clickHotspot(world, 'drawer');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'wind') {
    clickHotspot(world, 'drawer');
    clickHotspot(world, 'clock');
    clickHotspot(world, 'clock');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    clickHotspot(world, 'drawer');
    clickHotspot(world, 'clock');
    clickHotspot(world, 'clock');
    clickHotspot(world, 'clock');
    world.time = world.winAt + 1.5;
    return { screen: SCREEN_WIN };
  }
  // cover：钥匙 + 齿轮都在手，钟开着，台词正在说齿轮的事
  clickHotspot(world, 'drawer');
  clickHotspot(world, 'clock');
  return { screen: SCREEN_PLAY };
}
