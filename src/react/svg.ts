import type { SvgNode } from '../core/rasterizer/svg-renderer.js';

const previousAttrs = new WeakMap<Element, SvgNode['attrs']>();

export function patchSvg(parent: Element, tree: SvgNode, index = 0) {
  let el = parent.children[index];
  if (!el || el.localName !== tree.tag) {
    const next = document.createElementNS('http://www.w3.org/2000/svg', tree.tag);
    if (el) el.replaceWith(next);
    else parent.appendChild(next);
    el = next;
  }
  const previous = previousAttrs.get(el);
  if (previous) {
    for (const name in previous) if (!(name in tree.attrs)) el.removeAttribute(name);
  } else {
    for (const name of el.getAttributeNames()) if (!(name in tree.attrs)) el.removeAttribute(name);
  }
  for (const name in tree.attrs) {
    const value = tree.attrs[name];
    if (previous?.[name] !== value) el.setAttribute(name, String(value));
  }
  previousAttrs.set(el, tree.attrs);
  while (el.children.length > tree.children.length) el.lastElementChild!.remove();
  tree.children.forEach((child, i) => patchSvg(el, child, i));
}

export async function toPNG(svg: string, size: number): Promise<Blob> {
  if (!Number.isFinite(size) || size < 1 || size > 8192) throw new RangeError('PNG size must be 1–8192');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D unavailable for PNG export');
    context.drawImage(image, 0, 0, size, size);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      data => data ? resolve(data) : reject(new Error('PNG export failed')), 'image/png'
    ));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function saveBlob(blob: Blob, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
