// 对话框：当前这句台词是什么，以及怎么把它断成行，塞进对话框的宽度里。
// 台词本身存在 world.dialogue 里（说话人 + 中文 + 英文），这里只负责“怎么显示”。

/** 当前要显示的台词：说话人、中文、英文。 */
export function currentDialogue(world) {
  return world.dialogue;
}

/**
 * 把一段文字按 canvas 的量字宽度断成行。
 * 中文按字断、英文按词断，混排时一个一个字往里加，加到放不下就换行。
 */
export function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    const next = line + ch;
    if (ctx.measureText(next).width > maxWidth && line !== '') {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** 说话人的名字要不要加冒号：中文名后面直接跟中文冒号。 */
export function speakerLabel(dialogue) {
  return `${dialogue.speaker}：`;
}
