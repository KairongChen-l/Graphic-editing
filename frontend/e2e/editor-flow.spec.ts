import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(__dirname, 'artifacts', 'ocr-fixture.png');
const pythonPath = path.join(__dirname, '..', '..', '.venv', 'Scripts', 'python.exe');

function countGreenDominantPixels(imagePath: string, region: { x: number; y: number; width: number; height: number }) {
  const png = PNG.sync.read(fs.readFileSync(imagePath));
  let greenPixels = 0;
  for (let y = region.y; y < region.y + region.height; y += 1) {
    for (let x = region.x; x < region.x + region.width; x += 1) {
      const index = (png.width * y + x) << 2;
      const r = png.data[index];
      const g = png.data[index + 1];
      const b = png.data[index + 2];
      if (g > r + 15 && g > b + 5) {
        greenPixels += 1;
      }
    }
  }
  return greenPixels;
}

function ocrWholeImage(imagePath: string) {
  const png = PNG.sync.read(fs.readFileSync(imagePath));
  return execFileSync(
    pythonPath,
    [path.join(__dirname, 'ocr_crop.py'), imagePath, '0', '0', String(png.width), String(png.height)],
    { encoding: 'utf8' }
  );
}

test.beforeAll(() => {
  execFileSync(pythonPath, [path.join(__dirname, 'create_fixture.py'), fixturePath], {
    stdio: 'inherit'
  });
});

test('live preview updates while editing, deleting, and adding text', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('等待上传图片');

  await page.getByLabel('上传图片').setInputFiles(fixturePath);
  await expect(page.getByRole('status')).toContainText(/识别完成：[2-9]\d* 个文字区域/, { timeout: 45_000 });
  await expect(page.getByRole('heading', { name: '原图' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '修改' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '预览' })).toBeVisible();
  await expect(page.getByLabel('原图内联文字编辑')).toHaveCount(0);

  await page.getByRole('button', { name: /2\. Price 199/ }).click();
  const inlineEditor = page.getByLabel('原图内联文字编辑');
  await expect(inlineEditor).toBeVisible();
  await inlineEditor.fill('Price 299');
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  await page.getByRole('button', { name: /1\./ }).click();
  await expect(page.getByLabel(/已修改文字 Price 299/)).toBeVisible();
  await page.getByLabel('原图内联文字编辑').fill('154.34元(20.00美元)');
  await page.getByLabel('字号').fill('46');
  await page.getByLabel('加粗').check();
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  await page.getByRole('button', { name: '添加文字框' }).click();
  await page.getByLabel('文字内容').fill('补充文字');
  await page.getByLabel('X 坐标').fill('360');
  await page.getByLabel('Y 坐标').fill('260');
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  await page.getByRole('button', { name: '删除这段文字' }).click();
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  await expect(page.getByText('1. 154.34元(20.00美元)')).toBeVisible();
  const previewImage = page.getByRole('img', { name: '修改后的实时预览图' });
  await expect(previewImage).toBeVisible();
  await expect(previewImage).toHaveAttribute('src', /\/api\/image\/.+\/preview\?v=/);

  const previewPath = path.join(__dirname, 'artifacts', 'editor-live-preview-image.png');
  await previewImage.screenshot({ path: previewPath });
  const previewText = ocrWholeImage(previewPath);
  expect(previewText).toContain('154.34');
  expect(previewText).toMatch(/Price\s*299/);
  expect(previewText).not.toContain('ABC123 Hello');

  expect(countGreenDominantPixels(previewPath, { x: 25, y: 55, width: 120, height: 35 })).toBeGreaterThan(60);
});

test('acceptance controls handle invalid upload, undo redo, OCR rerun, and export', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');

  const invalidPath = path.join(__dirname, 'artifacts', 'invalid-upload.txt');
  fs.writeFileSync(invalidPath, 'not an image');
  await page.getByLabel('上传图片').setInputFiles(invalidPath);
  await expect(page.getByRole('status')).toContainText('Only PNG and JPEG images are supported', { timeout: 15_000 });

  await page.getByLabel('上传图片').setInputFiles(fixturePath);
  await expect(page.getByRole('status')).toContainText(/识别完成：[2-9]\d* 个文字区域/, { timeout: 45_000 });
  await page.getByRole('button', { name: /2\. Price 199/ }).click();
  await page.getByLabel('原图内联文字编辑').fill('Price 299');
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  await expect(page.getByRole('button', { name: '撤销' })).toBeEnabled();
  await page.getByRole('button', { name: '撤销' }).click();
  await expect(page.getByRole('button', { name: /2\. Price 199/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '重做' })).toBeEnabled();
  await page.getByRole('button', { name: '重做' }).click();
  await expect(page.getByRole('button', { name: /2\. Price 299/ })).toBeVisible();

  await page.getByRole('button', { name: '重新识别' }).click();
  await expect(page.getByRole('status')).toContainText(/重新识别完成：[2-9]\d* 个文字区域/, { timeout: 45_000 });

  await page.getByRole('button', { name: /2\. Price 199/ }).click();
  await page.getByLabel('原图内联文字编辑').fill('Price 299');
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  const exportResponsePromise = page.waitForResponse((response) =>
    response.url().includes('/api/export/') && response.request().method() === 'POST' && response.status() === 200
  );
  await page.getByRole('button', { name: '导出 PNG' }).click();
  const exportResponse = await exportResponsePromise;
  expect(exportResponse.ok()).toBe(true);
  await expect(page.getByRole('status')).toContainText('PNG 已导出', { timeout: 15_000 });
});

test('mobile viewport keeps the core editing workflow usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await page.getByLabel('上传图片').setInputFiles(fixturePath);
  await expect(page.getByRole('status')).toContainText(/识别完成：[2-9]\d* 个文字区域/, { timeout: 45_000 });

  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(horizontalOverflow).toBeLessThanOrEqual(8);

  await expect(page.getByRole('heading', { name: '原图' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '修改' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '预览' })).toBeVisible();

  await page.getByRole('button', { name: /2\. Price 199/ }).click();
  const inlineEditor = page.getByLabel('原图内联文字编辑');
  await expect(inlineEditor).toBeVisible();
  await inlineEditor.fill('Price 299');
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  const previewImage = page.getByRole('img', { name: '修改后的实时预览图' });
  await expect(previewImage).toBeVisible();
  await expect(previewImage).toHaveAttribute('src', /\/api\/image\/.+\/preview\?v=/);
});
