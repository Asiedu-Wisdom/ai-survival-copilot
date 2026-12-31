// Prepares a screenshot in the browser before the Scam Checker sends it: redrawn on a white canvas
// and exported as JPEG. Redrawing drops hidden data (GPS position, camera details) and keeps the
// photo's rotation. No library: the size arithmetic is in pure functions, tested in tests/scam.test.ts.

/** Longest side sent to the AI, in pixels. Never enlarged. */
export const MAX_SIDE = 2000;
/** Target file size; 900 KB of JPEG is about 1.2 million base64 characters (server limit 1.3 million). */
export const MAX_BYTES = 900 * 1024;
/** Taller (or wider) than 3 to 1, the text would be too small to read once shrunk. */
export const MAX_RATIO = 3;

const QUALITIES = [0.85, 0.75, 0.65, 0.55];
const SHRINK = 0.8;
const MIN_SIDE = 600;

/** Size to draw at: the longest side at most `max`, never larger than the original. */
export function fitSize(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** True when one side is more than MAX_RATIO times the other. */
export function tooLong(width: number, height: number): boolean {
  return Math.max(width, height) > MAX_RATIO * Math.min(width, height);
}

/**
 * The exports to try, in order, until one is under MAX_BYTES: first lower the quality at full
 * size, then shrink the image step by step at the lowest quality, down to MIN_SIDE.
 */
export function exportPlan(width: number, height: number): { width: number; height: number; quality: number }[] {
  const first = fitSize(width, height);
  const plan = QUALITIES.map((quality) => ({ ...first, quality }));
  let side = Math.max(first.width, first.height);
  while (side * SHRINK >= MIN_SIDE) {
    side = Math.round(side * SHRINK);
    plan.push({ ...fitSize(width, height, side), quality: QUALITIES[QUALITIES.length - 1] });
  }
  return plan;
}

export type Prepared = { base64: string; url: string; width: number; height: number; bytes: number };
export class ScreenshotError extends Error {
  kind: "unreadable" | "too-long";
  constructor(kind: "unreadable" | "too-long") {
    super(kind);
    this.kind = kind;
  }
}

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    // "from-image" applies the photo's rotation (EXIF orientation).
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ScreenshotError("unreadable");
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new ScreenshotError("unreadable"))), "image/jpeg", quality));
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ""));
    r.onerror = () => reject(new ScreenshotError("unreadable"));
    r.readAsDataURL(blob);
  });
}

/** Redraws one file as a JPEG ready to send. The caller frees `url` with URL.revokeObjectURL. */
export async function prepareScreenshot(file: Blob): Promise<Prepared> {
  if (file.type && !IMAGE_TYPES.includes(file.type)) throw new ScreenshotError("unreadable");
  const bitmap = await decode(file);
  try {
    if (!bitmap.width || !bitmap.height) throw new ScreenshotError("unreadable");
    if (tooLong(bitmap.width, bitmap.height)) throw new ScreenshotError("too-long");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ScreenshotError("unreadable");
    let blob: Blob | null = null;
    let size = { width: 0, height: 0 };
    for (const step of exportPlan(bitmap.width, bitmap.height)) {
      if (canvas.width !== step.width || canvas.height !== step.height) {
        canvas.width = step.width;
        canvas.height = step.height;
        // White first: transparent PNG areas would turn black in a JPEG.
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, step.width, step.height);
        ctx.drawImage(bitmap, 0, 0, step.width, step.height);
      }
      blob = await toBlob(canvas, step.quality);
      size = step;
      if (blob.size <= MAX_BYTES) break;
    }
    if (!blob || blob.size > MAX_BYTES) throw new ScreenshotError("unreadable");
    return { base64: await toBase64(blob), url: URL.createObjectURL(blob), ...size, bytes: blob.size };
  } finally {
    bitmap.close();
  }
}
