import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Image as KonvaImage, Layer, Rect, Stage, Transformer } from 'react-konva';
import type Konva from 'konva';
import type { TextBlock } from '../types/textBlock';
import { getRectFromBox, moveBlockTo, resizeBlock } from '../utils/geometry';

type EditorCanvasProps = {
  imageUrl: string | null;
  imageWidth: number;
  imageHeight: number;
  blocks: TextBlock[];
  changedBlockIds?: Set<string>;
  selectedBlockId: string | null;
  showOverlays: boolean;
  onSelectBlock: (id: string | null) => void;
  onChangeBlock: (block: TextBlock) => void;
};

const MAX_CANVAS_WIDTH = 980;
const MAX_CANVAS_HEIGHT = 720;
const AUTO_FONT_FAMILY = '"Microsoft YaHei", "Microsoft JhengHei", SimHei, SimSun, Arial, sans-serif';

function useCanvasImage(src: string | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!src) {
      setImage(null);
      return;
    }

    const nextImage = new window.Image();
    nextImage.crossOrigin = 'anonymous';
    nextImage.onload = () => setImage(nextImage);
    nextImage.src = src;

    return () => {
      nextImage.onload = null;
    };
  }, [src]);

  return image;
}

export function EditorCanvas({
  imageUrl,
  imageWidth,
  imageHeight,
  blocks,
  changedBlockIds = new Set<string>(),
  selectedBlockId,
  showOverlays,
  onSelectBlock,
  onChangeBlock
}: EditorCanvasProps) {
  const image = useCanvasImage(imageUrl);
  const groupRefs = useRef<Record<string, Konva.Group | null>>({});
  const transformerRef = useRef<Konva.Transformer>(null);
  const inlineEditorRef = useRef<HTMLTextAreaElement>(null);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const visibleBlocks = showOverlays ? blocks.filter((block) => !block.deleted) : [];
  const committedBlocks = showOverlays
    ? blocks.filter((block) => changedBlockIds.has(block.id) && block.id !== selectedBlockId)
    : [];
  const selectedBlock = visibleBlocks.find((block) => block.id === selectedBlockId) ?? null;
  const selectedRect = selectedBlock ? getRectFromBox(selectedBlock.box) : null;

  const scale = useMemo(() => {
    if (!imageWidth || !imageHeight) {
      return 1;
    }

    return Math.min(MAX_CANVAS_WIDTH / imageWidth, MAX_CANVAS_HEIGHT / imageHeight, 1);
  }, [imageHeight, imageWidth]);

  const stageWidth = Math.max(320, Math.round(imageWidth * scale) || 720);
  const stageHeight = Math.max(240, Math.round(imageHeight * scale) || 420);

  useEffect(() => {
    const node = selectedBlockId ? groupRefs.current[selectedBlockId] : null;
    if (node && transformerRef.current) {
      transformerRef.current.nodes([node]);
      transformerRef.current.getLayer()?.batchDraw();
    } else {
      transformerRef.current?.nodes([]);
    }
  }, [selectedBlockId, visibleBlocks]);

  useEffect(() => {
    if (selectedBlockId && inlineEditorRef.current) {
      inlineEditorRef.current.focus({ preventScroll: true });
      inlineEditorRef.current.select();
    }
  }, [selectedBlockId]);

  if (!imageUrl) {
    return (
      <section className="canvas-empty" aria-label="画布">
        <p>上传 PNG 或 JPG 后开始编辑</p>
      </section>
    );
  }

  return (
    <section className="canvas-shell" aria-label="画布">
      <div className="canvas-stage-wrap" style={{ height: stageHeight, width: stageWidth }}>
        <Stage
          className="editor-stage"
          width={stageWidth}
          height={stageHeight}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={(event) => {
            if (event.target === event.target.getStage()) {
              onSelectBlock(null);
            }
          }}
        >
          <Layer>
            {image ? <KonvaImage image={image} width={imageWidth} height={imageHeight} /> : null}
            {visibleBlocks.map((block) => {
              const rect = getRectFromBox(block.box);
              const selected = selectedBlockId === block.id;
              const hovered = hoveredBlockId === block.id;

              return (
                <Group
                  draggable
                  key={block.id}
                  ref={(node) => {
                    groupRefs.current[block.id] = node;
                  }}
                  x={rect.x}
                  y={rect.y}
                  rotation={block.style.rotation}
                  onClick={() => onSelectBlock(block.id)}
                  onDragEnd={(event) => {
                    onChangeBlock(moveBlockTo(block, event.target.x(), event.target.y()));
                  }}
                  onMouseEnter={() => setHoveredBlockId(block.id)}
                  onMouseLeave={() => setHoveredBlockId((current) => (current === block.id ? null : current))}
                  onTap={() => onSelectBlock(block.id)}
                  onTransformEnd={(event) => {
                    const node = event.currentTarget;
                    const width = Math.max(8, rect.width * node.scaleX());
                    const height = Math.max(8, rect.height * node.scaleY());
                    node.scaleX(1);
                    node.scaleY(1);
                    onChangeBlock(resizeBlock(moveBlockTo(block, node.x(), node.y()), width, height));
                  }}
                >
                  <Rect
                    dash={selected ? [] : [4, 4]}
                    fill={selected ? 'rgba(255, 255, 255, 0.82)' : 'rgba(255, 255, 255, 0.001)'}
                    height={rect.height}
                    stroke={selected ? '#2563eb' : hovered ? '#14b8a6' : 'rgba(20, 184, 166, 0)'}
                    strokeWidth={selected ? 2 : hovered ? 1.5 : 0}
                    width={rect.width}
                  />
                </Group>
              );
            })}
            <Transformer
              ref={transformerRef}
              enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right', 'middle-left', 'middle-right']}
              rotateEnabled={false}
            />
          </Layer>
        </Stage>
        {committedBlocks.map((block) => {
          const rect = getRectFromBox(block.box);
          const commonStyle = {
            height: `${Math.max(16, rect.height * scale)}px`,
            left: `${rect.x * scale}px`,
            top: `${rect.y * scale}px`,
            transform: `rotate(${block.style.rotation}deg)`,
            width: `${Math.max(24, rect.width * scale)}px`
          };

          return (
            <div
              aria-label={`已修改文字 ${block.editedText || block.originalText || block.id}`}
              className="workbench-committed-block"
              data-testid={`workbench-committed-text-${block.id}`}
              key={block.id}
              style={commonStyle}
            >
              {!block.deleted ? (
                <span
                  style={{
                    color: block.style.color,
                    fontFamily: block.style.fontFamily === 'auto' ? AUTO_FONT_FAMILY : block.style.fontFamily,
                    fontSize: `${block.style.fontSize * scale}px`,
                    fontWeight: block.style.bold ? 700 : 400,
                    lineHeight: String(block.style.lineHeight)
                  }}
                >
                  {block.editedText}
                </span>
              ) : null}
            </div>
          );
        })}
        {selectedBlock && selectedRect ? (
          <textarea
            aria-label="原图内联文字编辑"
            className="inline-text-editor"
            ref={inlineEditorRef}
            spellCheck={false}
            style={{
              color: selectedBlock.style.color,
              fontFamily: selectedBlock.style.fontFamily === 'auto' ? AUTO_FONT_FAMILY : selectedBlock.style.fontFamily,
              fontSize: `${selectedBlock.style.fontSize * scale}px`,
              fontWeight: selectedBlock.style.bold ? 700 : 400,
              height: `${Math.max(28, selectedRect.height * scale)}px`,
              left: `${selectedRect.x * scale}px`,
              lineHeight: String(selectedBlock.style.lineHeight),
              top: `${selectedRect.y * scale}px`,
              transform: `rotate(${selectedBlock.style.rotation}deg)`,
              width: `${Math.max(48, selectedRect.width * scale)}px`
            }}
            value={selectedBlock.editedText}
            onChange={(event) => onChangeBlock({ ...selectedBlock, editedText: event.target.value })}
            onMouseDown={(event) => event.stopPropagation()}
          />
        ) : null}
      </div>
    </section>
  );
}
