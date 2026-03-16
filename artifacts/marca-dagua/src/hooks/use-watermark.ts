import { useState, useCallback } from "react";
import { fileToImage } from "@/lib/utils";

export type Position = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type FilterId = 'original' | 'dourado' | 'suave' | 'sepia' | 'pb' | 'fosco';

export interface FilterOption {
  id: FilterId;
  label: string;
  description: string;
  emoji: string;
}

export const FILTERS: FilterOption[] = [
  { id: 'original', label: 'Original',  description: 'Sem alterações',                 emoji: '🖼️' },
  { id: 'dourado',  label: 'Dourado',   description: 'Tom quente, luz de velas',       emoji: '✨' },
  { id: 'suave',    label: 'Suave',     description: 'Claro e luminoso, batizados',    emoji: '☁️' },
  { id: 'sepia',    label: 'Sépia',     description: 'Clássico e atemporal',           emoji: '📜' },
  { id: 'pb',       label: 'P&B',       description: 'Preto e branco, momentos solenes', emoji: '⚫' },
  { id: 'fosco',    label: 'Fosco',     description: 'Fosco elegante, estilo editorial', emoji: '🌫️' },
];

export interface WatermarkConfig {
  watermarkImage: File | null;
  opacity: number;
  sizeRatio: number;
  position: Position;
  margin: number;
  filter: FilterId;
}

/** Apply a filter to the canvas pixel data in-place */
function applyFilter(ctx: CanvasRenderingContext2D, w: number, h: number, filter: FilterId) {
  if (filter === 'original') return;

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];

    if (filter === 'dourado') {
      // Warm golden: boost reds/greens, cool down blues → candlelight feel
      r = Math.min(255, r * 1.15 + 20);
      g = Math.min(255, g * 1.05 + 8);
      b = Math.max(0, b * 0.82 - 10);
    } else if (filter === 'suave') {
      // Soft & bright: slight brightness + gentle desaturation → airy, clean
      const grey = 0.299 * r + 0.587 * g + 0.114 * b;
      r = Math.min(255, r * 0.75 + grey * 0.25 + 25);
      g = Math.min(255, g * 0.75 + grey * 0.25 + 25);
      b = Math.min(255, b * 0.75 + grey * 0.25 + 28);
    } else if (filter === 'sepia') {
      // Classic sepia
      const nr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      const ng = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      const nb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
      r = nr; g = ng; b = nb;
    } else if (filter === 'pb') {
      // Pure grayscale (luminosity method)
      const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      r = g = b = lum;
    } else if (filter === 'fosco') {
      // Matte/fade: lift shadows, reduce contrast, slight cool tint
      r = Math.min(255, r * 0.85 + 30);
      g = Math.min(255, g * 0.85 + 28);
      b = Math.min(255, b * 0.88 + 35);
    }

    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }

  ctx.putImageData(imageData, 0, 0);
}

export function useWatermark() {
  const [photos, setPhotos] = useState<File[]>([]);
  const [config, setConfig] = useState<WatermarkConfig>({
    watermarkImage: null,
    opacity: 0.8,
    sizeRatio: 0.2,
    position: 'bottom-right',
    margin: 0.03,
    filter: 'original',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState("");

  const updateConfig = useCallback((updates: Partial<WatermarkConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, []);

  const addPhotos = useCallback((newPhotos: File[]) => {
    setPhotos(prev => [...prev, ...newPhotos]);
  }, []);

  const removePhoto = useCallback((index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  /**
   * Draws source photo + optional filter + optional watermark onto canvas.
   * watermarkFile is optional so we can render filter-only previews.
   */
  const drawWatermark = useCallback(async (
    canvas: HTMLCanvasElement,
    sourceFile: File,
    watermarkFile: File | null,
    settings: WatermarkConfig,
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const toLoad: Promise<HTMLImageElement>[] = [fileToImage(sourceFile)];
      if (watermarkFile) toLoad.push(fileToImage(watermarkFile));
      const imgs = await Promise.all(toLoad);
      const sourceImg = imgs[0];
      const watermarkImg = watermarkFile ? imgs[1] : null;

      canvas.width = sourceImg.width;
      canvas.height = sourceImg.height;

      // Draw photo
      ctx.drawImage(sourceImg, 0, 0);

      // Apply colour filter to pixel data
      applyFilter(ctx, canvas.width, canvas.height, settings.filter);

      // Draw watermark on top (if provided)
      if (watermarkImg) {
        const targetWidth = canvas.width * settings.sizeRatio;
        const scale = targetWidth / watermarkImg.width;
        const targetHeight = watermarkImg.height * scale;

        const marginPx = canvas.width * settings.margin;
        let x = 0, y = 0;
        switch (settings.position) {
          case 'top-left':     x = marginPx; y = marginPx; break;
          case 'top-right':    x = canvas.width - targetWidth - marginPx; y = marginPx; break;
          case 'bottom-left':  x = marginPx; y = canvas.height - targetHeight - marginPx; break;
          case 'bottom-right': x = canvas.width - targetWidth - marginPx; y = canvas.height - targetHeight - marginPx; break;
        }

        ctx.globalAlpha = settings.opacity;
        ctx.drawImage(watermarkImg, x, y, targetWidth, targetHeight);
        ctx.globalAlpha = 1.0;
      }
    } catch (err) {
      console.error("Error drawing watermark:", err);
    }
  }, []);

  const processAndDownloadAll = async () => {
    if (photos.length === 0) return;

    setIsProcessing(true);

    const canvas = document.createElement('canvas');

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      setProcessStatus(`Processando ${i + 1}/${photos.length}...`);

      await drawWatermark(canvas, photo, config.watermarkImage, config);

      const blob = await new Promise<Blob | null>(resolve => {
        const type = photo.type === 'image/png' ? 'image/png' : 'image/jpeg';
        canvas.toBlob(b => resolve(b), type, 0.92);
      });

      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const extMatch = photo.name.match(/\.([^.]+)$/);
        const ext = extMatch ? extMatch[1] : 'jpg';
        const nameWithoutExt = photo.name.replace(/\.[^.]+$/, '');
        a.download = `${nameWithoutExt}_pascom.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if (i < photos.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 600));
        }
      }
    }

    setIsProcessing(false);
    setProcessStatus("");
  };

  return {
    photos, config, isProcessing, processStatus,
    addPhotos, removePhoto, updateConfig, drawWatermark, processAndDownloadAll,
  };
}
