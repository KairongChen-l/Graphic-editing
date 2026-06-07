import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TextEditorPanel } from './TextEditorPanel';
import type { TextBlock } from '../types/textBlock';

const block: TextBlock = {
  id: 'text_1',
  originalText: '原始文字',
  editedText: '原始文字',
  box: [
    [20, 30],
    [140, 30],
    [140, 70],
    [20, 70]
  ],
  confidence: 0.88,
  style: {
    fontSize: 28,
    color: '#222222',
    bold: false,
    fontFamily: 'auto',
    rotation: 0,
    lineHeight: 1.2
  }
};

describe('TextEditorPanel', () => {
  it('updates selected block text style and position without changing original text', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <TextEditorPanel
        block={block}
        blocks={[block]}
        selectedBlockId={block.id}
        onChange={onChange}
        onDelete={vi.fn()}
        onSelect={vi.fn()}
      />
    );

    await user.clear(screen.getByLabelText('文字内容'));
    await user.type(screen.getByLabelText('文字内容'), '新文字');
    await user.clear(screen.getByLabelText('字号'));
    await user.type(screen.getByLabelText('字号'), '32');
    await user.click(screen.getByLabelText('加粗'));
    await user.clear(screen.getByLabelText('X 坐标'));
    await user.type(screen.getByLabelText('X 坐标'), '40');

    const latest = onChange.mock.calls[onChange.mock.calls.length - 1][0] as TextBlock;
    expect(latest.originalText).toBe('原始文字');
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ editedText: '新文字' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ style: expect.objectContaining({ fontSize: 32 }) })
    );
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ style: expect.objectContaining({ bold: true }) })
    );
    expect(latest.box[0][0]).toBe(40);
  });

  it('deletes selected text block', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();

    render(
      <TextEditorPanel
        block={block}
        blocks={[block]}
        selectedBlockId={block.id}
        onChange={vi.fn()}
        onDelete={onDelete}
        onSelect={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: '删除这段文字' }));

    expect(onDelete).toHaveBeenCalledWith(block);
  });

  it('shows an empty state when no text block is selected', () => {
    render(<TextEditorPanel block={null} blocks={[]} selectedBlockId={null} onChange={vi.fn()} onDelete={vi.fn()} onSelect={vi.fn()} />);

    expect(screen.getByText('选择一个文字框后编辑属性。OCR 漏识别时可点击“添加文字框”。')).toBeInTheDocument();
  });

  it('selects blocks from the text block list', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <TextEditorPanel
        block={null}
        blocks={[block]}
        selectedBlockId={null}
        onChange={vi.fn()}
        onDelete={vi.fn()}
        onSelect={onSelect}
      />
    );

    await user.click(screen.getByRole('button', { name: '1. 原始文字' }));

    expect(onSelect).toHaveBeenCalledWith(block.id);
  });
});
