import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toolbar } from './Toolbar';

describe('Toolbar', () => {
  it('exposes workflow actions with disabled states', async () => {
    const user = userEvent.setup();
    const handlers = {
      onUpload: vi.fn(),
      onRunOcr: vi.fn(),
      onAddText: vi.fn(),
      onGeneratePreview: vi.fn(),
      onExport: vi.fn(),
      onUndo: vi.fn(),
      onRedo: vi.fn()
    };

    render(
      <Toolbar
        canAddText
        canRunOcr
        canPreview
        canExport
        canUndo
        canRedo={false}
        isBusy={false}
        isLivePreviewing={false}
        {...handlers}
      />
    );

    const file = new File(['image'], 'demo.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('上传图片'), file);
    await user.click(screen.getByRole('button', { name: '重新识别' }));
    await user.click(screen.getByRole('button', { name: '添加文字框' }));
    await user.click(screen.getByRole('button', { name: '生成预览' }));
    await user.click(screen.getByRole('button', { name: '导出 PNG' }));
    await user.click(screen.getByRole('button', { name: '撤销' }));

    expect(handlers.onUpload).toHaveBeenCalledWith(file);
    expect(handlers.onRunOcr).toHaveBeenCalledTimes(1);
    expect(handlers.onAddText).toHaveBeenCalledTimes(1);
    expect(handlers.onGeneratePreview).toHaveBeenCalledTimes(1);
    expect(handlers.onExport).toHaveBeenCalledTimes(1);
    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: '切换预览' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重做' })).toBeDisabled();
  });

  it('shows live preview progress and disables expensive actions while previewing', () => {
    render(
      <Toolbar
        canAddText
        canRunOcr
        canPreview
        canExport
        canUndo
        canRedo
        isBusy={false}
        isLivePreviewing
        onAddText={vi.fn()}
        onExport={vi.fn()}
        onGeneratePreview={vi.fn()}
        onRedo={vi.fn()}
        onRunOcr={vi.fn()}
        onUndo={vi.fn()}
        onUpload={vi.fn()}
      />
    );

    expect(screen.getByText('实时预览中')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '生成预览' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '导出 PNG' })).toBeDisabled();
  });
});
