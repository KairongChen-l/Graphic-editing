import { useEffect, useState } from 'react';
import { Trash2, Type } from 'lucide-react';
import type { TextBlock } from '../types/textBlock';
import { getRectFromBox, moveBlockTo, resizeBlock } from '../utils/geometry';

type TextEditorPanelProps = {
  block: TextBlock | null;
  blocks: TextBlock[];
  selectedBlockId: string | null;
  onSelect: (id: string) => void;
  onChange: (block: TextBlock) => void;
  onDelete: (block: TextBlock) => void;
};

function toNumber(value: string, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function TextEditorPanel({ block, blocks, selectedBlockId, onSelect, onChange, onDelete }: TextEditorPanelProps) {
  const [draft, setDraft] = useState<TextBlock | null>(block);
  const visibleBlocks = blocks.filter((item) => !item.deleted);

  useEffect(() => {
    setDraft(block);
  }, [block]);

  if (!draft) {
    return (
      <aside className="side-panel empty-panel">
        <Type aria-hidden="true" size={26} />
        {visibleBlocks.length ? (
          <div className="block-list block-list-empty">
            {visibleBlocks.map((item, index) => (
              <button key={item.id} onClick={() => onSelect(item.id)} type="button">
                {index + 1}. {item.editedText || item.originalText || '未命名文字'}
              </button>
            ))}
          </div>
        ) : null}
        <p>选择一个文字框后编辑属性。OCR 漏识别时可点击“添加文字框”。</p>
      </aside>
    );
  }

  const rect = getRectFromBox(draft.box);

  const updateDraft = (next: TextBlock) => {
    setDraft(next);
    onChange(next);
  };

  return (
    <aside className="side-panel" aria-label="文字属性">
      <div className="block-list" aria-label="文字区域列表">
        {visibleBlocks.map((item, index) => (
          <button
            aria-pressed={selectedBlockId === item.id}
            key={item.id}
            onClick={() => onSelect(item.id)}
            title={item.editedText || item.originalText || '未命名文字'}
            type="button"
          >
            {index + 1}. {item.editedText || item.originalText || '未命名文字'}
          </button>
        ))}
      </div>

      <div className="panel-heading">
        <span>文字属性</span>
        <small>置信度 {(draft.confidence * 100).toFixed(0)}%</small>
      </div>

      <label>
        <span>原始文字</span>
        <input readOnly value={draft.originalText || '手动新增'} />
      </label>

      <label>
        <span>文字内容</span>
        <textarea
          aria-label="文字内容"
          rows={4}
          value={draft.editedText}
          onChange={(event) => updateDraft({ ...draft, editedText: event.target.value, deleted: false })}
        />
      </label>

      <div className="field-grid">
        <label>
          <span>字号</span>
          <input
            aria-label="字号"
            min={1}
            type="number"
            value={draft.style.fontSize}
            onChange={(event) =>
              updateDraft({
                ...draft,
                style: { ...draft.style, fontSize: toNumber(event.target.value, draft.style.fontSize) }
              })
            }
          />
        </label>

        <label>
          <span>颜色</span>
          <input
            aria-label="颜色"
            type="color"
            value={draft.style.color}
            onChange={(event) =>
              updateDraft({
                ...draft,
                style: { ...draft.style, color: event.target.value }
              })
            }
          />
        </label>
      </div>

      <label className="checkbox-row">
        <input
          aria-label="加粗"
          checked={draft.style.bold}
          type="checkbox"
          onChange={(event) =>
            updateDraft({
              ...draft,
              style: { ...draft.style, bold: event.target.checked }
            })
          }
        />
        <span>加粗</span>
      </label>

      <div className="field-grid">
        <label>
          <span>X 坐标</span>
          <input
            aria-label="X 坐标"
            type="number"
            value={Math.round(rect.x)}
            onChange={(event) => updateDraft(moveBlockTo(draft, toNumber(event.target.value, rect.x), rect.y))}
          />
        </label>

        <label>
          <span>Y 坐标</span>
          <input
            aria-label="Y 坐标"
            type="number"
            value={Math.round(rect.y)}
            onChange={(event) => updateDraft(moveBlockTo(draft, rect.x, toNumber(event.target.value, rect.y)))}
          />
        </label>

        <label>
          <span>宽度</span>
          <input
            aria-label="宽度"
            min={1}
            type="number"
            value={Math.round(rect.width)}
            onChange={(event) =>
              updateDraft(resizeBlock(draft, Math.max(1, toNumber(event.target.value, rect.width)), rect.height))
            }
          />
        </label>

        <label>
          <span>高度</span>
          <input
            aria-label="高度"
            min={1}
            type="number"
            value={Math.round(rect.height)}
            onChange={(event) =>
              updateDraft(resizeBlock(draft, rect.width, Math.max(1, toNumber(event.target.value, rect.height))))
            }
          />
        </label>
      </div>

      <button className="danger-button" onClick={() => onDelete(draft)} type="button">
        <Trash2 aria-hidden="true" size={18} />
        删除这段文字
      </button>
    </aside>
  );
}
