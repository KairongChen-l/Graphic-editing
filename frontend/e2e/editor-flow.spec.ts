import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(__dirname, 'artifacts', 'ocr-fixture.png');
const pythonPath = path.join(__dirname, '..', '..', '.venv', 'Scripts', 'python.exe');

function medianColorInRegion(imagePath: string, region: { x: number; y: number; width: number; height: number }) {
  const png = PNG.sync.read(fs.readFileSync(imagePath));
  const colors: number[][] = [];
  for (let y = region.y; y < region.y + region.height; y += 1) {
    for (let x = region.x; x < region.x + region.width; x += 1) {
      const index = (png.width * y + x) << 2;
      const r = png.data[index];
      const g = png.data[index + 1];
      const b = png.data[index + 2];
      if (r < 245 || g < 245 || b < 245) {
        colors.push([r, g, b]);
      }
    }
  }
  colors.sort((a, b) => a[1] - b[1]);
  return colors[Math.floor(colors.length / 2)] ?? [255, 255, 255];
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
  await expect(page.getByRole('heading', { name: '原图编辑' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '实时预览' })).toBeVisible();
  await expect(page.getByLabel('原图内联文字编辑')).toHaveCount(0);

  await page.getByRole('button', { name: /2\. Price 199/ }).click();
  const inlineEditor = page.getByLabel('原图内联文字编辑');
  await expect(inlineEditor).toBeVisible();
  await inlineEditor.fill('Price 299');
  await expect(page.getByRole('status')).toContainText('实时预览已更新', { timeout: 30_000 });

  await page.getByRole('button', { name: /1\./ }).click();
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
  expect(previewText).toContain('Price 299');
  expect(previewText).not.toContain('ABC123 Hello');

  const greenText = medianColorInRegion(previewPath, { x: 50, y: 110, width: 190, height: 55 });
  expect(greenText[1]).toBeGreaterThan(greenText[0]);
  expect(greenText[1]).toBeGreaterThan(greenText[2]);
});
