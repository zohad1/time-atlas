import type { Reign } from '@/shared/api';
import { pigmentHex } from '@/shared/pigments';
import { yearToPosition } from '@/shared/timeScale';
import type { TimelineData } from '@/shared/types';

export interface Size {
  width: number;
  height: number;
}

const FONT = 'Forum, serif';
const INK = '#1d1712';
const LIGHT = '#fffaf0';

/** Prepares a canvas for sharp drawing and returns its context in CSS pixels. */
export function prepareCanvas(canvas: HTMLCanvasElement, { width, height }: Size) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  context?.setTransform(ratio, 0, 0, ratio, 0, 0);
  context?.clearRect(0, 0, width, height);
  return context;
}

interface Band {
  id: string;
  name: string;
  pigment: number;
  top: number[];
  bottom: number[];
}

/**
 * Stacks the largest states around a centre line. Height follows total area to the power of 0.6,
 * which keeps early states visible next to the British Empire.
 */
export function layoutBands({ years, series }: TimelineData, { width, height }: Size) {
  const totals = years.map((_, i) => series.reduce((sum, { areas }) => sum + (areas[i] ?? 0), 0));
  const largest = Math.max(...totals) ** 0.6;
  const offsets = totals.map((total) => (height - (total ** 0.6 / largest) * height) / 2);
  const xs = years.map((year) => yearToPosition(year) * width);

  const bands: Band[] = series.map(({ id, name, pigment, areas }) => {
    const top: number[] = [];
    const bottom: number[] = [];
    for (const [i, area] of areas.entries()) {
      const total = totals[i] ?? 0;
      const thickness = total ? (area / total) * (total ** 0.6 / largest) * height : 0;
      const start = offsets[i] ?? 0;
      top.push(start);
      bottom.push(start + thickness);
      offsets[i] = start + thickness;
    }
    return { id, name, pigment, top, bottom };
  });
  return { xs, bands };
}

export function drawStream(context: CanvasRenderingContext2D, data: TimelineData, size: Size) {
  const { xs, bands } = layoutBands(data, size);
  for (const { pigment, top, bottom } of bands) {
    context.beginPath();
    for (const [i, x] of xs.entries()) context.lineTo(x, top[i] ?? 0);
    for (let i = xs.length - 1; i >= 0; i--) context.lineTo(xs[i] ?? 0, bottom[i] ?? 0);
    context.closePath();
    context.fillStyle = pigmentHex(pigment);
    context.fill();
    context.strokeStyle = INK;
    context.lineWidth = 0.5;
    context.stroke();
  }
  for (const band of bands) drawBandName(context, band, xs);
}

/** Writes the name where the band is thickest, if there is room for it. */
function drawBandName(context: CanvasRenderingContext2D, band: Band, xs: number[]) {
  const thickness = band.top.map((top, i) => (band.bottom[i] ?? 0) - top);
  const peak = thickness.indexOf(Math.max(...thickness));
  const height = thickness[peak] ?? 0;
  if (height < 13) return;

  const isWide = (i: number) => (thickness[i] ?? 0) > height * 0.55;
  let left = peak;
  let right = peak;
  while (left > 0 && isWide(left - 1)) left--;
  while (right < xs.length - 1 && isWide(right + 1)) right++;
  const room = (xs[right] ?? 0) - (xs[left] ?? 0);

  const text = band.name.replace(/^(Republic|Kingdom|Tsardom) of /, '');
  const fontSize = Math.min(15, height * 0.62);
  context.font = `${fontSize}px ${FONT}`;
  if (context.measureText(text).width > room - 6) return;
  const middle = Math.round((left + right) / 2);
  drawText(context, text, ((xs[left] ?? 0) + (xs[right] ?? 0)) / 2, centreOf(band, middle));
}

const centreOf = (band: Band, i: number) => ((band.top[i] ?? 0) + (band.bottom[i] ?? 0)) / 2;

/** The same strip, showing who ruled one place. */
export function drawReigns(context: CanvasRenderingContext2D, reigns: Reign[], size: Size) {
  const top = size.height * 0.16;
  const height = size.height * 0.68;
  for (const { name, pigment, from, to } of reigns) {
    const x = yearToPosition(from) * size.width;
    const width = Math.max(1.5, yearToPosition(to) * size.width - x);
    context.fillStyle = pigmentHex(pigment);
    context.fillRect(x, top, width, height);
    context.strokeStyle = INK;
    context.lineWidth = 0.75;
    context.strokeRect(x, top, width, height);

    context.font = `14px ${FONT}`;
    const lines = wrapText(context, name, width - 10);
    if (!lines) continue;
    for (const [i, line] of lines.entries()) {
      drawText(context, line, x + width / 2, top + height / 2 + (i - (lines.length - 1) / 2) * 15);
    }
  }
}

/** Splits into at most three lines, or returns null when it cannot fit. */
function wrapText(context: CanvasRenderingContext2D, text: string, room: number): string[] | null {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (context.measureText(longer).width <= room) {
      line = longer;
      continue;
    }
    if (!line || context.measureText(word).width > room) return null;
    lines.push(line);
    line = word;
  }
  lines.push(line);
  return lines.length <= 3 ? lines : null;
}

function drawText(context: CanvasRenderingContext2D, text: string, x: number, y: number) {
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = 2.5;
  context.strokeStyle = 'rgba(29, 23, 18, 0.55)';
  context.strokeText(text, x, y);
  context.fillStyle = LIGHT;
  context.fillText(text, x, y);
}
