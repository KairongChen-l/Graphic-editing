import type { ImageInfo, OcrResponse, RenderResponse } from '../types/image';
import type { TextBlock } from '../types/textBlock';

const DEFAULT_API_BASE_URL = 'http://localhost:8000';

type RenderRequest = {
  blocks: TextBlock[];
};

export type ImageApi = {
  uploadImage(file: File): Promise<ImageInfo>;
  runOcr(imageId: string): Promise<OcrResponse>;
  generatePreview(imageId: string, blocks: TextBlock[]): Promise<RenderResponse>;
  exportPng(imageId: string, blocks: TextBlock[]): Promise<RenderResponse>;
  resolveAssetUrl(path: string): string;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `请求失败：${response.status}`);
  }

  return response.json() as Promise<T>;
}

function postBlocks(baseUrl: string, path: string, blocks: TextBlock[]) {
  const body: RenderRequest = { blocks };

  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then((response) => readJson<RenderResponse>(response));
}

export function createImageApi(baseUrl = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL): ImageApi {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

  return {
    async uploadImage(file) {
      const body = new FormData();
      body.append('file', file);

      const response = await fetch(`${normalizedBaseUrl}/api/upload`, {
        method: 'POST',
        body
      });

      return readJson<ImageInfo>(response);
    },

    async runOcr(imageId) {
      const response = await fetch(`${normalizedBaseUrl}/api/ocr/${imageId}`, {
        method: 'POST'
      });

      return readJson<OcrResponse>(response);
    },

    generatePreview(imageId, blocks) {
      return postBlocks(normalizedBaseUrl, `/api/preview/${imageId}`, blocks);
    },

    exportPng(imageId, blocks) {
      return postBlocks(normalizedBaseUrl, `/api/export/${imageId}`, blocks);
    },

    resolveAssetUrl(path) {
      if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
        return path;
      }

      return `${normalizedBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    }
  };
}

export const imageApi = createImageApi();
