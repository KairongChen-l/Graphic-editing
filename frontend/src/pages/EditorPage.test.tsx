import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorPage } from './EditorPage';
import type { ImageApi } from '../api/imageApi';
import type { TextBlock } from '../types/textBlock';

vi.mock('../components/EditorCanvas', () => ({
  EditorCanvas: ({
    blocks,
    selectedBlockId,
    showOverlays,
    onChangeBlock,
    onSelectBlock
  }: {
    blocks: Array<{ id: string; editedText: string; deleted?: boolean }>;
    selectedBlockId: string | null;
    showOverlays: boolean;
    onChangeBlock: (block: { id: string; editedText: string; deleted?: boolean }) => void;
    onSelectBlock: (id: string) => void;
  }) => {
    const selectedBlock = blocks.find((block) => block.id === selectedBlockId && !block.deleted);

    return (
      <div aria-label="画布">
        {showOverlays
          ? blocks
              .filter((block) => !block.deleted)
              .map((block) => (
                <button
                  aria-pressed={selectedBlockId === block.id}
                  key={block.id}
                  onClick={() => onSelectBlock(block.id)}
                >
                  {block.editedText}
                </button>
              ))
          : null}
        {selectedBlock ? (
          <textarea
            aria-label="原图内联文字编辑"
            value={selectedBlock.editedText}
            onChange={(event) => onChangeBlock({ ...selectedBlock, editedText: event.target.value })}
          />
        ) : null}
      </div>
    );
  }
}));

const api: ImageApi = {
  uploadImage: vi.fn(),
  runOcr: vi.fn(),
  generatePreview: vi.fn(),
  exportPng: vi.fn(),
  resolveAssetUrl: (path: string) => `http://localhost:8000${path}`
};

function mockSuccessfulUploadAndOcr() {
  vi.mocked(api.uploadImage).mockResolvedValue({
    imageId: 'img_1',
    width: 320,
    height: 180,
    format: 'png',
    originalUrl: '/api/image/img_1/original'
  });
  vi.mocked(api.runOcr).mockResolvedValue({
    imageId: 'img_1',
    blocks: [
      {
        id: 'text_1',
        originalText: 'ABC123',
        editedText: 'ABC123',
        box: [
          [10, 10],
          [120, 10],
          [120, 50],
          [10, 50]
        ],
        confidence: 0.91,
        style: {
          fontSize: 24,
          color: '#1f1f1f',
          bold: false,
          fontFamily: 'auto',
          rotation: 0,
          lineHeight: 1.2
        }
      }
    ]
  });
  vi.mocked(api.generatePreview).mockResolvedValue({
    imageId: 'img_1',
    variant: 'preview',
    url: '/api/image/img_1/preview',
    width: 320,
    height: 180
  });
  vi.mocked(api.exportPng).mockResolvedValue({
    imageId: 'img_1',
    variant: 'export',
    url: '/api/image/img_1/export',
    width: 320,
    height: 180
  });
}

function mockSuccessfulUploadWithNoOcrBlocks() {
  mockSuccessfulUploadAndOcr();
  vi.mocked(api.runOcr).mockResolvedValue({
    imageId: 'img_1',
    blocks: []
  });
}

function textBlock(overrides: Partial<TextBlock> = {}): TextBlock {
  return {
    id: 'text_1',
    originalText: 'ABC123',
    editedText: 'ABC123',
    box: [
      [10, 10],
      [120, 10],
      [120, 50],
      [10, 50]
    ],
    confidence: 0.91,
    style: {
      fontSize: 24,
      color: '#1f1f1f',
      bold: false,
      fontFamily: 'auto',
      rotation: 0,
      lineHeight: 1.2
    },
    ...overrides
  };
}

async function uploadFixture(user: ReturnType<typeof userEvent.setup>) {
  await user.upload(screen.getByLabelText('上传图片'), new File(['demo'], 'demo.png', { type: 'image/png' }));
  await waitFor(() => expect(api.runOcr).toHaveBeenCalledWith('img_1'));
}

describe('EditorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('auto-generates preview while editing text', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    expect(screen.getByRole('heading', { name: '原图' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '修改' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '预览' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '原始参考图' })).toHaveAttribute(
      'src',
      'http://localhost:8000/api/image/img_1/original'
    );

    await user.click(screen.getByRole('button', { name: 'ABC123' }));
    await user.clear(screen.getByLabelText('原图内联文字编辑'));
    await user.type(screen.getByLabelText('原图内联文字编辑'), '新文字');

    await waitFor(() => {
      expect(api.generatePreview).toHaveBeenLastCalledWith(
        'img_1',
        expect.arrayContaining([expect.objectContaining({ editedText: '新文字' })])
      );
    });
    await waitFor(() => expect(screen.getByText('实时预览已更新')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '新文字' })).toBeVisible();
    expect(screen.getByRole('img', { name: '修改后的实时预览图' })).toHaveAttribute(
      'src',
      expect.stringContaining('http://localhost:8000/api/image/img_1/preview')
    );
  });

  it('sends style-only changes to live preview', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await user.click(screen.getByRole('button', { name: 'ABC123' }));
    await user.clear(screen.getByLabelText('字号'));
    await user.type(screen.getByLabelText('字号'), '36');

    await waitFor(() => {
      expect(api.generatePreview).toHaveBeenLastCalledWith(
        'img_1',
        expect.arrayContaining([
          expect.objectContaining({
            editedText: 'ABC123',
            style: expect.objectContaining({ fontSize: 36 })
          })
        ])
      );
    });
  });

  it('marks OCR text as deleted for live preview rendering', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await user.click(screen.getByRole('button', { name: 'ABC123' }));
    await user.click(screen.getByRole('button', { name: '删除这段文字' }));

    await waitFor(() => {
      expect(api.generatePreview).toHaveBeenLastCalledWith(
        'img_1',
        expect.arrayContaining([expect.objectContaining({ id: 'text_1', deleted: true, editedText: '' })])
      );
    });
  });

  it('adds a manual text block when OCR misses text', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadWithNoOcrBlocks();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await waitFor(() => expect(screen.getByText('未识别到文字，可手动添加文字框')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: '添加文字框' }));
    await user.clear(screen.getByLabelText('文字内容'));
    await user.type(screen.getByLabelText('文字内容'), '补充文字');

    await waitFor(() => {
      expect(api.generatePreview).toHaveBeenLastCalledWith(
        'img_1',
        expect.arrayContaining([expect.objectContaining({ originalText: '', editedText: '补充文字' })])
      );
    });
  });

  it('can still export current edit state', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await user.click(screen.getByRole('button', { name: 'ABC123' }));
    await user.clear(screen.getByLabelText('文字内容'));
    await user.type(screen.getByLabelText('文字内容'), '导出文字');
    await waitFor(() => expect(api.generatePreview).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole('button', { name: '导出 PNG' })).not.toBeDisabled());
    await user.click(screen.getByRole('button', { name: '导出 PNG' }));

    expect(api.exportPng).toHaveBeenCalledWith(
      'img_1',
      expect.arrayContaining([expect.objectContaining({ editedText: '导出文字' })])
    );
  });

  it('surfaces upload failures in the status bar', async () => {
    const user = userEvent.setup();
    vi.mocked(api.uploadImage).mockRejectedValue(new Error('Only PNG and JPEG images are supported'));

    render(<EditorPage api={api} />);

    await user.upload(screen.getByLabelText('上传图片'), new File(['bad'], 'bad.png', { type: 'image/png' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Only PNG and JPEG images are supported'));
    expect(api.runOcr).not.toHaveBeenCalled();
  });

  it('reruns OCR and replaces the current block list', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();
    vi.mocked(api.runOcr)
      .mockResolvedValueOnce({ imageId: 'img_1', blocks: [textBlock()] })
      .mockResolvedValueOnce({
        imageId: 'img_1',
        blocks: [textBlock({ id: 'text_2', originalText: 'XYZ789', editedText: 'XYZ789' })]
      });

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await user.click(screen.getByRole('button', { name: '重新识别' }));

    await waitFor(() => expect(api.runOcr).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('重新识别完成：1 个文字区域'));
    expect(screen.getByRole('button', { name: '1. XYZ789' })).toBeVisible();
  });

  it('supports explicit preview generation using the current edit state', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await user.click(screen.getByRole('button', { name: 'ABC123' }));
    await user.clear(screen.getByLabelText('原图内联文字编辑'));
    await user.type(screen.getByLabelText('原图内联文字编辑'), '手动预览');
    await user.click(screen.getByRole('button', { name: '生成预览' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/预览已生成|实时预览已更新/));
    expect(api.generatePreview).toHaveBeenCalledWith(
      'img_1',
      expect.arrayContaining([expect.objectContaining({ editedText: '手动预览' })])
    );
  });

  it('undoes and redoes text edits without losing history', async () => {
    const user = userEvent.setup();
    mockSuccessfulUploadAndOcr();

    render(<EditorPage api={api} />);

    await uploadFixture(user);
    await user.click(screen.getByRole('button', { name: 'ABC123' }));
    fireEvent.change(screen.getByLabelText('原图内联文字编辑'), { target: { value: '撤销重做' } });

    await waitFor(() => expect(screen.getByText('实时预览已更新')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: '撤销' })).not.toBeDisabled());
    await user.click(screen.getByRole('button', { name: '撤销' }));
    expect(screen.getByRole('button', { name: 'ABC123' })).toBeVisible();
    expect(screen.getByRole('button', { name: '重做' })).not.toBeDisabled();

    await user.click(screen.getByRole('button', { name: '重做' }));
    expect(screen.getByRole('button', { name: '撤销重做' })).toBeVisible();
  });
});
