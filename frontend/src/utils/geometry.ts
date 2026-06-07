import type { Point, TextBlock } from '../types/textBlock';

export type RectBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function getRectFromBox(box: Point[]): RectBox {
  const xs = box.map(([x]) => x);
  const ys = box.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const width = Math.max(...xs) - x;
  const height = Math.max(...ys) - y;

  return { x, y, width, height };
}

export function moveBlockTo(block: TextBlock, x: number, y: number): TextBlock {
  const rect = getRectFromBox(block.box);
  const dx = x - rect.x;
  const dy = y - rect.y;

  return {
    ...block,
    box: block.box.map(([pointX, pointY]) => [pointX + dx, pointY + dy])
  };
}

export function resizeBlock(block: TextBlock, width: number, height: number): TextBlock {
  const rect = getRectFromBox(block.box);

  return {
    ...block,
    box: [
      [rect.x, rect.y],
      [rect.x + width, rect.y],
      [rect.x + width, rect.y + height],
      [rect.x, rect.y + height]
    ]
  };
}
