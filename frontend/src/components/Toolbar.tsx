import {
  Download,
  FileSearch,
  ImagePlus,
  PlusSquare,
  Redo2,
  RotateCcw,
  Save,
  Undo2
} from 'lucide-react';

type ToolbarProps = {
  canRunOcr: boolean;
  canPreview: boolean;
  canExport: boolean;
  canAddText: boolean;
  canUndo: boolean;
  canRedo: boolean;
  isBusy: boolean;
  isLivePreviewing: boolean;
  onUpload: (file: File) => void;
  onRunOcr: () => void;
  onAddText: () => void;
  onGeneratePreview: () => void;
  onExport: () => void;
  onUndo: () => void;
  onRedo: () => void;
};

export function Toolbar({
  canRunOcr,
  canPreview,
  canExport,
  canAddText,
  canUndo,
  canRedo,
  isBusy,
  isLivePreviewing,
  onUpload,
  onRunOcr,
  onAddText,
  onGeneratePreview,
  onExport,
  onUndo,
  onRedo
}: ToolbarProps) {
  return (
    <header className="toolbar" aria-label="编辑器工具栏">
      <label className="file-button">
        <ImagePlus aria-hidden="true" size={18} />
        <span>上传图片</span>
        <input
          aria-label="上传图片"
          accept="image/png,image/jpeg"
          type="file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              onUpload(file);
              event.currentTarget.value = '';
            }
          }}
        />
      </label>

      <button disabled={!canRunOcr || isBusy} onClick={onRunOcr} type="button">
        <FileSearch aria-hidden="true" size={18} />
        重新识别
      </button>
      <button disabled={!canAddText || isBusy} onClick={onAddText} type="button">
        <PlusSquare aria-hidden="true" size={18} />
        添加文字框
      </button>
      <button disabled={!canPreview || isBusy || isLivePreviewing} onClick={onGeneratePreview} type="button">
        <Save aria-hidden="true" size={18} />
        生成预览
      </button>
      <button disabled={!canExport || isBusy || isLivePreviewing} onClick={onExport} type="button">
        <Download aria-hidden="true" size={18} />
        导出 PNG
      </button>

      <span className="toolbar-separator" />

      <button disabled={!canUndo || isBusy || isLivePreviewing} onClick={onUndo} type="button">
        <Undo2 aria-hidden="true" size={18} />
        撤销
      </button>
      <button disabled={!canRedo || isBusy || isLivePreviewing} onClick={onRedo} type="button">
        <Redo2 aria-hidden="true" size={18} />
        重做
      </button>
      {isBusy || isLivePreviewing ? (
        <span className="busy-indicator">
          <RotateCcw aria-hidden="true" size={16} />
          {isLivePreviewing ? '实时预览中' : '处理中'}
        </span>
      ) : null}
    </header>
  );
}
