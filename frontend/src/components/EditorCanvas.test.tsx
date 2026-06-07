import { fireEvent, render, screen } from '@testing-library/react';
import React, { forwardRef, useImperativeHandle } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { EditorCanvas } from './EditorCanvas';
import type { TextBlock } from '../types/textBlock';

vi.mock('react-konva', () => {
  type MockKonvaProps = React.PropsWithChildren<Record<string, any>>;
  const Stage = ({
    children,
    scaleX: _scaleX,
    scaleY: _scaleY,
    onMouseDown: _onMouseDown,
    ...props
  }: MockKonvaProps) => (
    <div data-testid="stage" {...props}>
      {children}
    </div>
  );
  const Layer = ({ children }: React.PropsWithChildren) => <div data-testid="layer">{children}</div>;
  const Group = forwardRef<HTMLDivElement, MockKonvaProps>(
    (
      {
        children,
        draggable: _draggable,
        onClick,
        onDragEnd: _onDragEnd,
        onMouseEnter,
        onMouseLeave,
        onTap: _onTap,
        onTransformEnd: _onTransformEnd,
        rotation: _rotation,
        x: _x,
        y: _y,
        ...props
      },
      ref
    ) => (
      <div
        data-testid="ocr-hit-region"
        onClick={onClick as React.MouseEventHandler<HTMLDivElement>}
        onMouseEnter={onMouseEnter as React.MouseEventHandler<HTMLDivElement>}
        onMouseLeave={onMouseLeave as React.MouseEventHandler<HTMLDivElement>}
        ref={ref}
        {...props}
      >
        {children}
      </div>
    )
  );
  const Rect = (props: Record<string, unknown>) => <div data-testid="ocr-region-rect" {...props} />;
  const Image = () => <img alt="source canvas" data-testid="konva-image" />;
  const Text = ({ text }: { text: string }) => <span data-testid="unexpected-konva-text">{text}</span>;
  const Transformer = forwardRef((_props, ref) => {
    useImperativeHandle(ref, () => ({
      getLayer: () => ({ batchDraw: vi.fn() }),
      nodes: vi.fn()
    }));
    return <div data-testid="transformer" />;
  });
  return { Group, Image, Layer, Rect, Stage, Text, Transformer };
});

const block: TextBlock = {
  id: 'text_1',
  originalText: '144.54元(20.00美元)',
  editedText: '144.54元(20.00美元)',
  box: [
    [100, 80],
    [360, 80],
    [360, 120],
    [100, 120]
  ],
  confidence: 0.85,
  style: {
    fontSize: 28,
    color: '#1f1f1f',
    bold: false,
    fontFamily: 'auto',
    rotation: 0,
    lineHeight: 1.2
  }
};

const changedBlock: TextBlock = {
  ...block,
  editedText: '154.34元(20.00美元)',
  style: {
    ...block.style,
    color: '#2f3437',
    fontSize: 30,
    bold: true
  }
};

const secondBlock: TextBlock = {
  ...block,
  id: 'text_2',
  originalText: '汇率',
  editedText: '汇率',
  box: [
    [100, 140],
    [180, 140],
    [180, 172],
    [100, 172]
  ]
};

describe('EditorCanvas', () => {
  it('keeps OCR text hidden in the original pane while preserving selectable hit regions', () => {
    render(
      <EditorCanvas
        blocks={[block]}
        imageHeight={480}
        imageUrl="/demo.png"
        imageWidth={720}
        selectedBlockId={null}
        showOverlays
        onChangeBlock={vi.fn()}
        onSelectBlock={vi.fn()}
      />
    );

    expect(screen.getByTestId('ocr-hit-region')).toBeInTheDocument();
    expect(screen.queryByTestId('unexpected-konva-text')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('144.54元(20.00美元)')).not.toBeInTheDocument();
  });

  it('renders a selected inline editor anchored to the block and updates text changes', async () => {
    const onChangeBlock = vi.fn();

    render(
      <EditorCanvas
        blocks={[block]}
        imageHeight={480}
        imageUrl="/demo.png"
        imageWidth={720}
        selectedBlockId="text_1"
        showOverlays
        onChangeBlock={onChangeBlock}
        onSelectBlock={vi.fn()}
      />
    );

    const inlineEditor = screen.getByLabelText('原图内联文字编辑');
    expect(inlineEditor).toHaveValue('144.54元(20.00美元)');
    expect(inlineEditor).toHaveStyle({ left: '100px', top: '80px', width: '260px', height: '40px' });

    fireEvent.change(inlineEditor, { target: { value: '154.34元(20.00美元)' } });

    expect(onChangeBlock).toHaveBeenLastCalledWith(expect.objectContaining({ editedText: '154.34元(20.00美元)' }));
  });

  it('selects a block through the transparent hit region', () => {
    const onSelectBlock = vi.fn();

    render(
      <EditorCanvas
        blocks={[block]}
        imageHeight={480}
        imageUrl="/demo.png"
        imageWidth={720}
        selectedBlockId={null}
        showOverlays
        onChangeBlock={vi.fn()}
        onSelectBlock={onSelectBlock}
      />
    );

    fireEvent.click(screen.getByTestId('ocr-hit-region'));
    expect(onSelectBlock).toHaveBeenCalledWith('text_1');
  });

  it('renders committed changed text when another block is selected', () => {
    render(
      <EditorCanvas
        blocks={[changedBlock, secondBlock]}
        changedBlockIds={new Set(['text_1'])}
        imageHeight={480}
        imageUrl="/demo.png"
        imageWidth={720}
        selectedBlockId="text_2"
        showOverlays
        onChangeBlock={vi.fn()}
        onSelectBlock={vi.fn()}
      />
    );

    const committedText = screen.getByTestId('workbench-committed-text-text_1');
    expect(committedText).toHaveTextContent('154.34元(20.00美元)');
    expect(screen.getByLabelText('原图内联文字编辑')).toHaveValue('汇率');
  });
});
