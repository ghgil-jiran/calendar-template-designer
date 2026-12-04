const asset = path => new URL(path, import.meta.url).href;
const WEB_IMAGE_DPI = 220;

function trimBox(page, PDFName) {
 if (!page.node.has(PDFName.of('TrimBox'))) throw new Error('최종 인쇄본에 재단 영역(TrimBox)이 없습니다.');
 const box = page.getTrimBox(), media = page.getMediaBox();
 if (!Object.values(box).every(Number.isFinite) || box.width <= 0 || box.height <= 0 ||
     box.x < media.x - .01 || box.y < media.y - .01 ||
     box.x + box.width > media.x + media.width + .01 || box.y + box.height > media.y + media.height + .01) {
  throw new Error('최종 인쇄본의 재단 영역이 페이지 범위를 벗어났습니다.');
 }
 return box;
}

async function imagePlacements(page, pdfjs, placements) {
 const { OPS, Util } = pdfjs;
 const { fnArray, argsArray } = await page.getOperatorList({ annotationMode: pdfjs.AnnotationMode.DISABLE });
 const uses = new Map(), stack = [];
 let softMaskDepth = 0;
 let matrix = [1, 0, 0, 1, 0, 0];

 // Measure the full image transform, including placements inside Form XObjects.
 for (let i = 0; i < fnArray.length; i++) {
  const op = fnArray[i], args = argsArray[i];
  if (op === OPS.beginGroup && args[0]?.smask) softMaskDepth++;
  if (op === OPS.endGroup && args[0]?.smask) softMaskDepth--;
  if (op === OPS.save || op === OPS.paintFormXObjectBegin || op === OPS.beginGroup) stack.push(matrix);
  if (op === OPS.restore || op === OPS.paintFormXObjectEnd || op === OPS.endGroup) {
   matrix = stack.pop() || [1, 0, 0, 1, 0, 0];
  }
  const transform = op === OPS.transform ? args : op === OPS.paintFormXObjectBegin ? args[0] : null;
  if (transform) matrix = Util.transform(matrix, transform);
  if (op !== OPS.paintImageXObject && op !== OPS.paintImageXObjectRepeat) continue;
  const [id, x, y] = args;
  const scaleX = op === OPS.paintImageXObjectRepeat ? Math.abs(x) : 1;
  const scaleY = op === OPS.paintImageXObjectRepeat ? Math.abs(y) : 1;
  const prior = uses.get(id) || [0, 0, false];
  uses.set(id, [
   Math.max(prior[0], Math.hypot(matrix[0], matrix[1]) * scaleX),
   Math.max(prior[1], Math.hypot(matrix[2], matrix[3]) * scaleY),
   prior[2] || softMaskDepth > 0
  ]);
 }
 const pageRefs = new Map();
 for (const [id, size] of uses) {
  const objects = id.startsWith('g_') ? page.commonObjs : page.objs;
  // Failed decodes and inline images have no replaceable image reference.
  const image = await new Promise(resolve => objects.get(id, resolve, () => resolve(null)));
  if (!/^\d+R\d*$/.test(image?.ref || '')) continue;
  const prior = placements.get(image.ref) || { width: 0, height: 0 };
  const placement = {
   width: Math.max(prior.width, size[0] * page.userUnit),
   height: Math.max(prior.height, size[1] * page.userUnit),
   usedAsMask: prior.usedAsMask || size[2]
  };
  placements.set(image.ref, placement);
  pageRefs.set(image.ref, image);
 }
 return pageRefs;
}

async function downsampleImages(source, rendered, pdfjs, lib, onProgress) {
 const { PDFName, PDFRawStream, PDFRef } = lib;
 const placements = new Map(), imagePages = new Map();
 const name = PDFName.of;
 // Pattern and Type 3 glyph paints can reach image resources outside the page operator list.
 const hasIndirectImageUses = source.context.enumerateIndirectObjects().some(([, value]) => {
  const dict = value.dict || value;
  return dict.get?.(name('PatternType')) || String(dict.get?.(name('Subtype'))) === '/Type3';
 });
 if (hasIndirectImageUses) return;
 for (let n = 1; n <= rendered.numPages; n++) {
  const page = await rendered.getPage(n);
  for (const ref of (await imagePlacements(page, pdfjs, placements)).keys()) imagePages.set(ref, n);
  page.cleanup();
 }
 const canvas = document.createElement('canvas'), input = document.createElement('canvas');
 for (let n = 1; n <= rendered.numPages; n++) {
  onProgress(n, rendered.numPages);
  const page = await rendered.getPage(n);
  for (const [key, image] of await imagePlacements(page, pdfjs, new Map())) {
   if (imagePages.get(key) !== n) continue;
   const [object, generation] = key.split('R').map(Number);
   const ref = PDFRef.of(object, generation || 0);
   const original = source.context.lookup(ref);
   if (!(original instanceof PDFRawStream)) continue;
   const dict = original.dict;
   // Retain stencil, masked and transparency-related images with their original color semantics.
   if (String(dict.get(name('Subtype'))) !== '/Image' ||
       ['Mask', 'SMask', 'ImageMask', 'SMaskInData', 'Alternates'].some(k => dict.has(name(k)))) continue;
   if (![pdfjs.ImageKind.RGB_24BPP, pdfjs.ImageKind.RGBA_32BPP].includes(image.kind) && !image.bitmap) continue;
   const placement = placements.get(key);
   if (placement.usedAsMask || !(placement.width > 0 && placement.height > 0)) continue;
   const width = Math.min(image.width, Math.ceil(placement.width * WEB_IMAGE_DPI / 72));
   const height = Math.min(image.height, Math.ceil(placement.height * WEB_IMAGE_DPI / 72));
   if (width === image.width && height === image.height) continue;
   canvas.width = width;
   canvas.height = height;
   const ctx = canvas.getContext('2d', { alpha: false });
   ctx.imageSmoothingQuality = 'high';
   if (image.bitmap) {
    ctx.drawImage(image.bitmap, 0, 0, width, height);
   } else {
    input.width = image.width;
    input.height = image.height;
    const inputCtx = input.getContext('2d');
    const pixels = inputCtx.createImageData(image.width, image.height);
    const stride = image.kind === pdfjs.ImageKind.RGB_24BPP ? 3 : 4;
    for (let i = 0, j = 0; i < pixels.data.length; i += 4, j += stride) {
     pixels.data[i] = image.data[j];
     pixels.data[i + 1] = image.data[j + 1];
     pixels.data[i + 2] = image.data[j + 2];
     pixels.data[i + 3] = 255;
    }
    inputCtx.putImageData(pixels, 0, 0);
    ctx.drawImage(input, 0, 0, width, height);
   }
   const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .88));
   if (!jpeg || jpeg.size >= original.getContentsSize()) continue;
   const replacement = dict.clone();
   for (const key of ['Decode', 'DecodeParms', 'Intent', 'Length']) replacement.delete(name(key));
   for (const [key, value] of Object.entries({
    Width: width, Height: height, BitsPerComponent: 8, ColorSpace: 'DeviceRGB', Filter: 'DCTDecode'
   })) replacement.set(name(key), source.context.obj(value));
   source.context.assign(ref, PDFRawStream.of(replacement, new Uint8Array(await jpeg.arrayBuffer())));
  }
  page.cleanup();
 }
}

function drawBindingMarks(page, view, box, lib) {
 const viewport = view.getViewport({ scale: 1 / view.userUnit });
 const [x1, y1] = viewport.convertToViewportPoint(box.x, box.y);
 const [x2, y2] = viewport.convertToViewportPoint(box.x + box.width, box.y + box.height);
 const left = Math.min(x1, x2), top = Math.min(y1, y2);
 const [x, y] = viewport.convertToPdfPoint(left, top);
 const [xx, xy] = viewport.convertToPdfPoint(left + 1, top);
 const [yx, yy] = viewport.convertToPdfPoint(left, top - 1);
 page.pushOperators(lib.pushGraphicsState(), lib.concatTransformationMatrix(xx - x, xy - y, yx - x, yy - y, x, y));
 for (const r of window.ACDLCanvasProductionGuides.bindingRects(Math.abs(x2 - x1), Math.abs(y2 - y1))) {
  const radius = Math.min(.6 * 72 / 25.4 / view.userUnit, r.width / 2, r.height / 2);
  const path = `M ${radius} 0 H ${r.width - radius} Q ${r.width} 0 ${r.width} ${radius} V ${r.height - radius} Q ${r.width} ${r.height} ${r.width - radius} ${r.height} H ${radius} Q 0 ${r.height} 0 ${r.height - radius} V ${radius} Q 0 0 ${radius} 0 Z`;
  page.drawSvgPath(path, { x: r.x, y: -r.y, opacity: .55, color: lib.rgb(198 / 255, 200 / 255, 202 / 255) });
 }
 page.pushOperators(lib.popGraphicsState());
}

export async function createWebPrintPdf(bytes, { desk = false, onProgress = () => {} } = {}) {
 const [pdfjs, lib] = await Promise.all([
  import(asset('./pdfjs/pdf.mjs')), import(asset('./pdf-tools/pdf-lib.esm.min.js'))
 ]);
 const source = await lib.PDFDocument.load(bytes, { updateMetadata: false });
 const boxes = source.getPages().map(page => trimBox(page, lib.PDFName));
 if (!boxes.length) throw new Error('최종 인쇄본에 페이지가 없습니다.');
 pdfjs.GlobalWorkerOptions.workerSrc = asset('./pdfjs/pdf.worker.mjs');
 const task = pdfjs.getDocument({
  data: bytes.slice(), isEvalSupported: false, useWasm: true, iccUrl: asset('./pdfjs/iccs/'),
  wasmUrl: asset('./pdfjs/wasm/'), cMapUrl: asset('./pdfjs/cmaps/'), cMapPacked: true,
  standardFontDataUrl: asset('./pdfjs/standard_fonts/')
 });
 try {
  const rendered = await task.promise;
  await downsampleImages(source, rendered, pdfjs, lib, onProgress);
  const result = await lib.PDFDocument.create();
  const copier = lib.PDFObjectCopier.for(source.context, result.context);
  // Copy the catalog's color and layer settings with the same reference map as the pages.
  for (const key of ['OutputIntents', 'OCProperties']) {
   const name = lib.PDFName.of(key), value = source.catalog.get(name);
   if (value) result.catalog.set(name, copier.copy(value));
  }
  for (const [index, original] of source.getPages().entries()) {
   const node = copier.copy(original.node);
   const page = lib.PDFPage.of(node, result.context.register(node), result);
   const box = boxes[index];
   for (const kind of ['Media', 'Crop', 'Bleed', 'Trim', 'Art']) {
    page['set' + kind + 'Box'](box.x, box.y, box.width, box.height);
   }
   result.addPage(page);
   if (desk) drawBindingMarks(page, await rendered.getPage(index + 1), box, lib);
  }
  result.setTitle('Calendar Web Preview');
  return await result.save();
 } finally {
  await task.destroy();
 }
}
