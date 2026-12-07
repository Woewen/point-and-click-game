// 带种子的随机数：同一颗种子永远给出同一串数字，
// 所以尘埃、猫尾巴的摆动在截图里也是确定的，不会两次不一样。

/** mulberry32：小而快的种子随机数发生器。 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 用一颗种子造一串 [0,1) 的数，够画一整幅画的尘埃用。 */
export function seededList(seed, count) {
  const next = mulberry32(seed);
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(next());
  return out;
}
