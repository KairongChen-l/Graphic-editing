# 图片文字识别与可视化编辑工具需求及技术方案

## 1. 项目目标

实现一个本地运行的 React 网页版图片文字编辑工具。

用户可以上传一张图片，系统自动识别图片上的文字，并在可视化界面中显示可点击的文字区域。用户点击某段文字后，可以弹出编辑框修改文字内容。修改后，系统需要擦除原文字，并用尽可能相同的文字大小、颜色、粗细、格式和字体重新绘制新文字。

第一阶段优先保证视觉一致；在视觉一致稳定后，再逐步优化到未修改区域的像素级一致。

## 2. 当前已确认需求

### 2.1 运行方式

第一阶段支持本地运行。

后续需要预留多人部署能力，包括用户管理、图片存储、异步 OCR 任务和服务端部署。

### 2.2 前端形式

使用 React 网页版。

本地启动后，用户通过浏览器访问编辑器页面，例如：

- 前端地址：`http://localhost:5173`
- 后端地址：`http://localhost:8000`

### 2.3 图片类型

第一阶段主要支持以下图片：

- 截图
- 商品图
- 证件图片
- 文档图片

### 2.4 文字类型

需要支持：

- 中文
- 英文
- 数字
- 中英文数字混合内容

### 2.5 图片质量要求

上传后的原图必须尽量保持原画质：

- 不缩放原图
- 不压缩原图
- 不改变原始尺寸
- 不对整张图片做重新采样
- 未修改区域尽量保持不变
- 第一阶段导出格式固定为 PNG

后续可增加更多导出格式。

### 2.6 一致性目标

优先级如下：

1. 先保证视觉一致。
2. 再逐步优化像素级一致。

视觉一致包括：

- 文字位置接近原图
- 文字大小接近原图
- 文字颜色接近原图
- 文字粗细接近原图
- 文字方向接近原图
- 修改后整体观感自然

像素级一致主要针对未编辑区域，要求后续尽量做到未编辑区域与原图完全一致。

## 3. 重要限制说明

在只有一张普通图片、没有 PSD/AI/源文件/文字图层/原始字体文件的情况下，无法绝对保证新文字与原文字完全一致。

尤其以下情况会增加难度：

- 特殊字体
- 品牌字体
- 艺术字
- 弯曲文字
- 透视文字
- 渐变文字
- 阴影文字
- 描边文字
- 背景复杂且文字覆盖了重要纹理
- 文字和背景颜色接近
- 图片本身分辨率较低或有压缩噪点

因此第一版目标应定义为：尽量高度还原视觉效果，并提供手动微调能力。

## 4. 推荐技术栈

### 4.1 前端

- React
- Vite
- TypeScript
- react-konva 或 fabric.js

推荐第一版使用 `react-konva`，用于实现：

- 图片画布展示
- OCR 文字框覆盖层
- 点击选择文字
- 拖拽文字框
- 调整文字框大小
- 画布缩放
- 预览修改结果

### 4.2 后端

- Python
- FastAPI
- PaddleOCR
- OpenCV
- Pillow
- NumPy

各模块职责：

- FastAPI：提供上传、OCR、预览、导出接口
- PaddleOCR：识别中英文和数字文字
- OpenCV：生成文字 mask、背景修复、图像处理
- Pillow：无损读取、文字绘制、PNG 导出
- NumPy：图像数组处理

### 4.3 本地存储

第一版使用本地文件系统存储：

- 原图
- OCR 结果
- 编辑状态
- 预览图
- 导出图

后续多人部署时再升级为对象存储和数据库。

## 5. 推荐项目结构

```text
graphic-editing/
  PROJECT_REQUIREMENTS.md
  backend/
    app/
      main.py
      api/
        upload.py
        ocr.py
        preview.py
        export.py
      services/
        ocr_service.py
        image_service.py
        render_service.py
        storage_service.py
      models/
        image_models.py
        text_models.py
      storage/
        originals/
        previews/
        exports/
    requirements.txt

  frontend/
    src/
      api/
        client.ts
        imageApi.ts
      components/
        EditorCanvas.tsx
        TextOverlay.tsx
        TextEditorPanel.tsx
        Toolbar.tsx
      pages/
        EditorPage.tsx
      types/
        image.ts
        textBlock.ts
    package.json
```

## 6. 核心功能流程

```text
用户上传图片
  ↓
后端保存原图
  ↓
后端执行 OCR
  ↓
返回文字内容、坐标和初步样式
  ↓
前端显示原图和文字框
  ↓
用户点击某个文字框
  ↓
弹出编辑框或右侧编辑面板
  ↓
用户修改文字内容
  ↓
前端提交修改内容
  ↓
后端擦除原文字并重绘新文字
  ↓
返回预览图
  ↓
用户确认后导出 PNG
```

## 7. 前端功能设计

### 7.1 主界面

第一版直接进入编辑器，不做营销首页。

界面包括：

- 顶部工具栏
- 中间图片画布
- 右侧文字属性面板
- 底部或角落状态提示

### 7.2 顶部工具栏

包含：

- 上传图片
- 重新识别
- 原图/预览切换
- 导出 PNG
- 撤销
- 重做

### 7.3 图片画布

画布需要支持：

- 显示原图
- 等比例缩放预览
- 保留原始图片坐标映射
- 显示 OCR 识别出的文字区域框
- 点击文字区域选中
- 拖动文字区域
- 调整文字区域大小
- 支持放大和缩小查看细节

### 7.4 文字编辑

点击文字后，支持：

- 修改文字内容
- 修改字号
- 修改颜色
- 修改粗细
- 修改字体
- 修改位置
- 修改旋转角度

第一版可以先实现文字内容、字号、颜色、粗细和位置调整。

### 7.5 手动修正能力

由于 OCR 和样式识别不可能总是准确，第一版必须提供手动调整能力，包括：

- 修正识别文字
- 调整文字框位置
- 调整文字框大小
- 调整字体大小
- 调整颜色

## 8. 后端接口设计

### 8.1 上传图片

```http
POST /api/upload
```

功能：

- 接收图片文件
- 保存原图
- 返回图片 ID 和图片基础信息

返回示例：

```json
{
  "imageId": "img_001",
  "width": 1920,
  "height": 1080,
  "format": "png",
  "originalUrl": "/api/image/img_001/original"
}
```

### 8.2 OCR 识别

```http
POST /api/ocr/{imageId}
```

功能：

- 对指定图片执行 OCR
- 返回识别到的文字块

返回示例：

```json
{
  "imageId": "img_001",
  "blocks": [
    {
      "id": "text_001",
      "originalText": "ABC123",
      "editedText": "ABC123",
      "box": [[120, 80], [260, 80], [260, 120], [120, 120]],
      "confidence": 0.96,
      "style": {
        "fontSize": 32,
        "color": "#1f1f1f",
        "bold": false,
        "fontFamily": "auto",
        "rotation": 0,
        "lineHeight": 1.2
      }
    }
  ]
}
```

### 8.3 生成预览

```http
POST /api/preview/{imageId}
```

功能：

- 接收用户修改后的文字块
- 擦除原文字
- 绘制新文字
- 返回预览图地址

### 8.4 导出 PNG

```http
POST /api/export/{imageId}
```

功能：

- 根据当前编辑状态生成最终 PNG
- 保持原图尺寸
- 返回下载地址

### 8.5 获取图片

```http
GET /api/image/{imageId}/{variant}
```

`variant` 支持：

- `original`
- `preview`
- `export`

## 9. 数据结构设计

### 9.1 TextBlock

```ts
type TextBlock = {
  id: string;
  originalText: string;
  editedText: string;
  box: [number, number][];
  confidence: number;
  style: TextStyle;
};
```

### 9.2 TextStyle

```ts
type TextStyle = {
  fontSize: number;
  color: string;
  bold: boolean;
  fontFamily: string;
  rotation: number;
  lineHeight: number;
};
```

### 9.3 ImageState

```ts
type ImageState = {
  imageId: string;
  width: number;
  height: number;
  originalUrl: string;
  previewUrl?: string;
  blocks: TextBlock[];
};
```

## 10. 图像处理策略

### 10.1 原图保护

后端必须保留一份未修改原图。

所有编辑操作都基于原图和编辑状态重新生成预览，不直接覆盖原图。

### 10.2 文字擦除

对被编辑文字区域生成 mask，然后进行背景修复。

第一版策略：

- 简单背景：采样周围颜色填充
- 普通复杂背景：OpenCV inpainting
- 高级复杂背景：后续接入 LaMa 模型

### 10.3 文字重绘

使用 Pillow 在透明图层上绘制新文字，然后合成到原图。

需要考虑：

- 字号
- 字色
- 字重
- 字体
- 旋转角度
- 行高
- 文字框尺寸

### 10.4 字体处理

第一版默认使用系统字体或项目内置字体。

如果无法识别原字体，则：

- 自动选择最接近的字体
- 允许用户手动选择字体
- 允许用户手动调整字号和粗细

## 11. 导出策略

第一版固定导出 PNG。

PNG 是无损格式，最适合当前“不压缩画质”的需求。

后续可扩展：

- PNG
- TIFF
- JPEG
- WEBP lossless

注意：JPEG 导出一定会重新编码，无法保证严格无损。

## 12. 后续多人部署预留

本地版架构需要为后续部署预留空间。

后续多人部署可升级为：

```text
React 前端
  ↓
FastAPI API 服务
  ↓
任务队列 Celery / RQ
  ↓
OCR Worker
  ↓
对象存储 S3 / MinIO
  ↓
数据库 PostgreSQL
```

需要支持：

- 用户登录
- 图片历史记录
- 权限管理
- 大图异步 OCR
- 任务队列
- 云端对象存储
- 多用户隔离
- 图片自动清理策略

## 13. 第一版 MVP 范围

第一版实现：

- React 网页界面
- 本地图片上传
- 原图预览
- PaddleOCR 文字识别
- 文字区域可点击
- 修改文字内容
- 手动调整字号、颜色、粗细和位置
- 后端擦除原文字
- 后端重绘新文字
- 生成预览图
- 导出 PNG

第一版暂不强制实现：

- 多用户登录
- 云端部署
- 数据库
- 高级字体识别
- 艺术字重建
- 弯曲文字编辑
- 渐变文字编辑
- 像素级差异热力图

## 14. 验收标准

第一版验收标准：

1. 可以在本地启动前端和后端。
2. 可以上传 PNG/JPG 图片。
3. 上传后图片尺寸不被改变。
4. 可以识别中文、英文和数字。
5. OCR 结果能以文字框形式显示在图片上。
6. 点击文字框可以编辑文字内容。
7. 修改后可以生成预览图。
8. 预览图中非编辑区域视觉上不应发生明显变化。
9. 新文字的位置、颜色和大小应尽量接近原文字。
10. 可以导出 PNG。
11. 导出的 PNG 与原图尺寸一致。

## 15. 后续优化方向

后续可以逐步增加：

- 字体自动匹配
- 描边文字支持
- 阴影文字支持
- 旋转文字增强
- 多行文字增强
- LaMa 背景修复
- 像素差异对比
- 批量编辑
- 图片历史记录
- 多人部署
- 权限控制
- 更多导出格式
