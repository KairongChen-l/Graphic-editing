import type { TextBlock } from './textBlock';

export type ImageInfo = {
  imageId: string;
  width: number;
  height: number;
  format: string;
  originalUrl: string;
};

export type ImageState = ImageInfo & {
  previewUrl?: string;
  blocks: TextBlock[];
};

export type OcrResponse = {
  imageId: string;
  blocks: TextBlock[];
};

export type RenderResponse = {
  imageId: string;
  variant: 'preview' | 'export';
  url: string;
  width: number;
  height: number;
};
