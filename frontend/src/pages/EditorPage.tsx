import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorCanvas } from '../components/EditorCanvas';
import { ImagePane } from '../components/ImagePane';
import { TextEditorPanel } from '../components/TextEditorPanel';
import { Toolbar } from '../components/Toolbar';
import { imageApi as defaultImageApi, type ImageApi } from '../api/imageApi';
import type { ImageState } from '../types/image';
import type { TextBlock } from '../types/textBlock';

type EditorPageProps = {
  api?: ImageApi;
};

type HistoryState = {
  past: TextBlock[][];
  future: TextBlock[][];
};

function sameJson(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function replaceBlock(blocks: TextBlock[], updatedBlock: TextBlock) {
  return blocks.map((block) => (block.id === updatedBlock.id ? updatedBlock : block));
}

function getChangedBlocks(blocks: TextBlock[], originalBlocks: TextBlock[]) {
  const originalById = new Map(originalBlocks.map((block) => [block.id, block]));

  return blocks.filter((block) => {
    const original = originalById.get(block.id);
    if (!original) {
      return !block.deleted;
    }

    return (
      Boolean(block.deleted) ||
      block.editedText !== original.originalText ||
      !sameJson(block.box, original.box) ||
      !sameJson(block.style, original.style)
    );
  });
}

async function triggerDownload(url: string, filename: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`下载失败：${response.status}`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}

function withCacheBuster(url: string) {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${Date.now()}`;
}

function createManualBlock(imageState: ImageState, index: number): TextBlock {
  const width = Math.max(120, Math.round(imageState.width * 0.25));
  const height = Math.max(36, Math.round(imageState.height * 0.08));
  const x = Math.max(0, Math.round((imageState.width - width) / 2));
  const y = Math.max(0, Math.round((imageState.height - height) / 2));

  return {
    id: `manual_${Date.now()}_${index}`,
    originalText: '',
    editedText: '新文字',
    box: [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height]
    ],
    confidence: 1,
    style: {
      fontSize: Math.max(18, Math.round(height * 0.65)),
      color: '#1f1f1f',
      bold: false,
      fontFamily: 'auto',
      rotation: 0,
      lineHeight: 1.2
    }
  };
}

export function EditorPage({ api = defaultImageApi }: EditorPageProps) {
  const [imageState, setImageState] = useState<ImageState | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [originalBlocks, setOriginalBlocks] = useState<TextBlock[]>([]);
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });
  const [status, setStatus] = useState('等待上传图片');
  const [isBusy, setIsBusy] = useState(false);
  const [isLivePreviewing, setIsLivePreviewing] = useState(false);
  const previewRequestRef = useRef(0);
  const lastPreviewSignatureRef = useRef('');

  const selectedBlock = useMemo(() => {
    return imageState?.blocks.find((block) => block.id === selectedBlockId && !block.deleted) ?? null;
  }, [imageState?.blocks, selectedBlockId]);

  const changedBlocks = useMemo(() => {
    return imageState ? getChangedBlocks(imageState.blocks, originalBlocks) : [];
  }, [imageState?.blocks, originalBlocks]);

  const changedBlockIds = useMemo(() => new Set(changedBlocks.map((block) => block.id)), [changedBlocks]);
  const previewImageUrl = imageState?.previewUrl ?? imageState?.originalUrl ?? null;
  const hasRenderedPreview = Boolean(imageState?.previewUrl);

  const commitBlocks = (blocks: TextBlock[]) => {
    setImageState((current) => {
      if (!current) {
        return current;
      }

      setHistory((currentHistory) => ({
        past: [...currentHistory.past, current.blocks],
        future: []
      }));

      return { ...current, blocks };
    });
  };

  useEffect(() => {
    if (!imageState || isBusy) {
      return;
    }

    if (!changedBlocks.length) {
      previewRequestRef.current += 1;
      lastPreviewSignatureRef.current = '';
      setIsLivePreviewing(false);
      if (imageState.previewUrl) {
        setImageState((current) => (current ? { ...current, previewUrl: undefined } : current));
      }
      return;
    }

    const previewSignature = JSON.stringify(changedBlocks);
    if (lastPreviewSignatureRef.current === previewSignature) {
      return;
    }

    const requestId = previewRequestRef.current + 1;
    previewRequestRef.current = requestId;
    setIsLivePreviewing(true);
    setStatus('正在实时预览');

    const timer = window.setTimeout(async () => {
      try {
        const preview = await api.generatePreview(imageState.imageId, changedBlocks);
        if (previewRequestRef.current !== requestId) {
          return;
        }
        setImageState((current) =>
          current && current.imageId === imageState.imageId
            ? { ...current, previewUrl: withCacheBuster(api.resolveAssetUrl(preview.url)) }
            : current
        );
        lastPreviewSignatureRef.current = previewSignature;
        setStatus('实时预览已更新');
      } catch (error) {
        if (previewRequestRef.current === requestId) {
          setStatus(error instanceof Error ? error.message : '实时预览失败');
        }
      } finally {
        if (previewRequestRef.current === requestId) {
          setIsLivePreviewing(false);
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
    };
  }, [api, changedBlocks, imageState?.imageId, isBusy]);

  const handleUpload = async (file: File) => {
    setIsBusy(true);
    setStatus('正在上传图片');

    try {
      const uploaded = await api.uploadImage(file);
      const originalUrl = api.resolveAssetUrl(uploaded.originalUrl);
      setImageState({ ...uploaded, originalUrl, blocks: [] });
      setOriginalBlocks([]);
      setSelectedBlockId(null);
      setHistory({ past: [], future: [] });
      previewRequestRef.current += 1;
      lastPreviewSignatureRef.current = '';
      setStatus('正在识别整张图片的文字');

      const ocr = await api.runOcr(uploaded.imageId);
      setImageState((current) => (current ? { ...current, blocks: ocr.blocks } : current));
      setOriginalBlocks(ocr.blocks);
      setSelectedBlockId(null);
      setStatus(ocr.blocks.length ? `识别完成：${ocr.blocks.length} 个文字区域` : '未识别到文字，可手动添加文字框');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '上传或识别失败');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRunOcr = async () => {
    if (!imageState) {
      return;
    }

    setIsBusy(true);
    setStatus('正在重新识别整张图片');

    try {
      const ocr = await api.runOcr(imageState.imageId);
      setHistory((currentHistory) => ({
        past: [...currentHistory.past, imageState.blocks],
        future: []
      }));
      setImageState({ ...imageState, blocks: ocr.blocks });
      setOriginalBlocks(ocr.blocks);
      setSelectedBlockId(null);
      previewRequestRef.current += 1;
      lastPreviewSignatureRef.current = '';
      setStatus(`重新识别完成：${ocr.blocks.length} 个文字区域`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '重新识别失败');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddText = () => {
    if (!imageState) {
      return;
    }

    const block = createManualBlock(imageState, imageState.blocks.length + 1);
    commitBlocks([...imageState.blocks, block]);
    setSelectedBlockId(block.id);
    setStatus('已添加文字框');
  };

  const handleBlockChange = (updatedBlock: TextBlock) => {
    if (!imageState) {
      return;
    }

    commitBlocks(replaceBlock(imageState.blocks, updatedBlock));
    setSelectedBlockId(updatedBlock.id);
    setStatus('编辑后将自动实时预览');
  };

  const handleDeleteBlock = (block: TextBlock) => {
    if (!imageState) {
      return;
    }

    const originalExists = originalBlocks.some((original) => original.id === block.id);
    const nextBlocks = originalExists
      ? replaceBlock(imageState.blocks, { ...block, editedText: '', deleted: true })
      : imageState.blocks.filter((item) => item.id !== block.id);
    commitBlocks(nextBlocks);
    setSelectedBlockId(null);
    setStatus(originalExists ? '已标记删除，正在实时预览' : '已删除手动文字框');
  };

  const handleGeneratePreview = async () => {
    if (!imageState) {
      return;
    }

    setIsBusy(true);
    setStatus('正在生成预览');

    try {
      const blocks = getChangedBlocks(imageState.blocks, originalBlocks);
      const preview = await api.generatePreview(imageState.imageId, blocks);
      setImageState({ ...imageState, previewUrl: withCacheBuster(api.resolveAssetUrl(preview.url)) });
      lastPreviewSignatureRef.current = JSON.stringify(blocks);
      setStatus('预览已生成');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '预览生成失败');
    } finally {
      setIsBusy(false);
    }
  };

  const handleExport = async () => {
    if (!imageState) {
      return;
    }

    setIsBusy(true);
    setStatus('正在导出 PNG');

    try {
      const blocks = getChangedBlocks(imageState.blocks, originalBlocks);
      const exported = await api.exportPng(imageState.imageId, blocks);
      if (import.meta.env.MODE !== 'test') {
        await triggerDownload(api.resolveAssetUrl(exported.url), `${imageState.imageId}.png`);
      }
      lastPreviewSignatureRef.current = JSON.stringify(blocks);
      setStatus('PNG 已导出');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '导出失败');
    } finally {
      setIsBusy(false);
    }
  };

  const handleUndo = () => {
    setImageState((current) => {
      if (!current || history.past.length === 0) {
        return current;
      }

      const previous = history.past[history.past.length - 1];
      setHistory({
        past: history.past.slice(0, -1),
        future: [current.blocks, ...history.future]
      });
      setSelectedBlockId(null);
      setStatus('已撤销');
      return { ...current, blocks: previous };
    });
  };

  const handleRedo = () => {
    setImageState((current) => {
      if (!current || history.future.length === 0) {
        return current;
      }

      const next = history.future[0];
      setHistory({
        past: [...history.past, current.blocks],
        future: history.future.slice(1)
      });
      setSelectedBlockId(null);
      setStatus('已重做');
      return { ...current, blocks: next };
    });
  };

  return (
    <main className="editor-page">
      <Toolbar
        canAddText={Boolean(imageState)}
        canExport={Boolean(imageState)}
        canPreview={Boolean(imageState)}
        canRedo={history.future.length > 0}
        canRunOcr={Boolean(imageState)}
        canUndo={history.past.length > 0}
        isBusy={isBusy}
        isLivePreviewing={isLivePreviewing}
        onAddText={handleAddText}
        onExport={handleExport}
        onGeneratePreview={handleGeneratePreview}
        onRedo={handleRedo}
        onRunOcr={handleRunOcr}
        onUndo={handleUndo}
        onUpload={handleUpload}
      />

      <div className="editor-layout">
        <ImagePane
          detail="只读参考"
          emptyText="上传图片后显示原图"
          imageAlt="原始参考图"
          imageUrl={imageState?.originalUrl ?? null}
          title="原图"
        />
        <section className="comparison-panel" aria-label="修改工作台">
          <div className="comparison-heading">
            <h2>修改</h2>
            <span>直接编辑文字</span>
          </div>
          <EditorCanvas
            blocks={imageState?.blocks ?? []}
            changedBlockIds={changedBlockIds}
            imageHeight={imageState?.height ?? 0}
            imageUrl={imageState?.originalUrl ?? null}
            imageWidth={imageState?.width ?? 0}
            selectedBlockId={selectedBlockId}
            showOverlays={true}
            onChangeBlock={handleBlockChange}
            onSelectBlock={setSelectedBlockId}
          />
        </section>
        <ImagePane
          ariaLabel="最终预览"
          detail={hasRenderedPreview ? '后端最终渲染' : '编辑后自动生成'}
          emptyText="上传图片后显示预览"
          imageAlt={hasRenderedPreview ? '修改后的实时预览图' : '预览占位图'}
          imageUrl={previewImageUrl}
          title="预览"
        />
        <TextEditorPanel
          block={selectedBlock}
          blocks={imageState?.blocks ?? []}
          selectedBlockId={selectedBlockId}
          onChange={handleBlockChange}
          onDelete={handleDeleteBlock}
          onSelect={setSelectedBlockId}
        />
      </div>

      <footer className="status-bar" role="status">
        {status}
      </footer>
    </main>
  );
}
