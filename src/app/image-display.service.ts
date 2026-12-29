import { Injectable } from '@angular/core';

/** A URL or an image file. */
export type ImageSource = string | Blob;

const OFF_ALPHA = 0.12;

/** Reproduces images on a canvas as a grid of digital display nodes. */
@Injectable({ providedIn: 'root' })
export class ImageDisplayService {
  /** Thumbnail of a YouTube video: 16:9, without black bars. */
  thumbnailUrl(youtubeId: string): string {
    return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/mqdefault.jpg`;
  }

  async load(source: ImageSource): Promise<HTMLImageElement> {
    const url = typeof source === 'string' ? source : URL.createObjectURL(source);
    const image = new Image();
    image.crossOrigin = 'anonymous'; // remote images must allow CORS to be sampled
    image.src = url;
    try {
      await image.decode();
      return image;
    } finally {
      if (typeof source !== 'string') URL.revokeObjectURL(url);
    }
  }

  /**
   * Draws the image across the canvas width, keeping its aspect ratio.
   * Brighter pixels light their nodes more, in the canvas's CSS color.
   */
  draw(canvas: HTMLCanvasElement, image: HTMLImageElement, nodeSize: number, invert = false): void {
    const width = canvas.clientWidth;
    if (!width || !image.naturalWidth || nodeSize <= 0) return;

    const columns = Math.max(1, Math.round(width / nodeSize));
    const step = width / columns;
    const rows = Math.max(1, Math.round((columns * image.naturalHeight) / image.naturalWidth));
    const height = rows * step;

    // Downscale the image so that each pixel corresponds to one node.
    const sample = document.createElement('canvas');
    sample.width = columns;
    sample.height = rows;
    const sampler = sample.getContext('2d', { willReadFrequently: true });
    const context = canvas.getContext('2d');
    if (!sampler || !context) return;
    sampler.imageSmoothingQuality = 'high';
    sampler.drawImage(image, 0, 0, columns, rows);
    const { data } = sampler.getImageData(0, 0, columns, rows);

    const ratio = window.devicePixelRatio || 1;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    context.fillStyle = getComputedStyle(canvas).color;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = (y * columns + x) * 4;
        const luminance = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        const opacity = data[i + 3] / 255;
        const level = (invert ? 1 - luminance : luminance) * opacity;
        context.globalAlpha = OFF_ALPHA + (1 - OFF_ALPHA) * level;
        context.fillRect(x * step, y * step, step * 0.8, step * 0.8);
      }
    }
  }
}
