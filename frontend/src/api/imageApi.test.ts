import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createImageApi } from './imageApi';
import type { TextBlock } from '../types/textBlock';

const sampleBlock: TextBlock = {
  id: 'text_1',
  originalText: 'ABC123',
  editedText: 'DEF456',
  box: [
    [10, 20],
    [110, 20],
    [110, 60],
    [10, 60]
  ],
  confidence: 0.94,
  style: {
    fontSize: 24,
    color: '#111111',
    bold: false,
    fontFamily: 'auto',
    rotation: 0,
    lineHeight: 1.2
  }
};

describe('imageApi', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uploads image files as multipart form data', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          imageId: 'img_1',
          width: 640,
          height: 360,
          format: 'png',
          originalUrl: '/api/image/img_1/original'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const api = createImageApi('http://localhost:8000');
    const file = new File(['image'], 'sample.png', { type: 'image/png' });

    await expect(api.uploadImage(file)).resolves.toMatchObject({
      imageId: 'img_1',
      width: 640,
      height: 360
    });

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8000/api/upload', {
      method: 'POST',
      body: expect.any(FormData)
    });
  });

  it('sends edited blocks to preview and export endpoints', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            imageId: 'img_1',
            variant: 'preview',
            url: '/api/image/img_1/preview',
            width: 640,
            height: 360
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            imageId: 'img_1',
            variant: 'export',
            url: '/api/image/img_1/export',
            width: 640,
            height: 360
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      );

    const api = createImageApi('http://localhost:8000');

    await api.generatePreview('img_1', [sampleBlock]);
    await api.exportPng('img_1', [sampleBlock]);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:8000/api/preview/img_1',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocks: [sampleBlock] })
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8000/api/export/img_1',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocks: [sampleBlock] })
      })
    );
  });

  it('runs OCR and resolves asset URLs consistently', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ imageId: 'img_1', blocks: [sampleBlock] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const api = createImageApi('http://localhost:8000/');

    await expect(api.runOcr('img_1')).resolves.toMatchObject({
      imageId: 'img_1',
      blocks: [sampleBlock]
    });

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8000/api/ocr/img_1', { method: 'POST' });
    expect(api.resolveAssetUrl('/api/image/img_1/original')).toBe('http://localhost:8000/api/image/img_1/original');
    expect(api.resolveAssetUrl('api/image/img_1/preview')).toBe('http://localhost:8000/api/image/img_1/preview');
    expect(api.resolveAssetUrl('https://assets.example/image.png')).toBe('https://assets.example/image.png');
  });

  it('surfaces backend error responses to the UI layer', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Only PNG and JPEG images are supported', { status: 400 }));

    const api = createImageApi('http://localhost:8000');
    const file = new File(['bad'], 'notes.txt', { type: 'text/plain' });

    await expect(api.uploadImage(file)).rejects.toThrow('Only PNG and JPEG images are supported');
  });
});
