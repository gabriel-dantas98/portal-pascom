import { useState, useCallback, useRef } from "react";
import { fileToImage } from "@/lib/utils";

export type Position = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface WatermarkConfig {
  watermarkImage: File | null;
  opacity: number; // 0 to 1
  sizeRatio: number; // 0.05 to 0.5 (5% to 50% of image width)
  position: Position;
  margin: number; // percentage of image width, e.g., 0.02 for 2%
}

export function useWatermark() {
  const [photos, setPhotos] = useState<File[]>([]);
  const [config, setConfig] = useState<WatermarkConfig>({
    watermarkImage: null,
    opacity: 0.8,
    sizeRatio: 0.2, // 20%
    position: 'bottom-right',
    margin: 0.03, // 3% margin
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

  // Core drawing logic used by both preview and final export
  const drawWatermark = async (
    canvas: HTMLCanvasElement, 
    sourceFile: File, 
    watermarkFile: File, 
    settings: WatermarkConfig
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const [sourceImg, watermarkImg] = await Promise.all([
        fileToImage(sourceFile),
        fileToImage(watermarkFile)
      ]);

      // Set canvas size to match source image
      canvas.width = sourceImg.width;
      canvas.height = sourceImg.height;

      // Draw original image
      ctx.drawImage(sourceImg, 0, 0);

      // Calculate watermark dimensions
      const targetWidth = canvas.width * settings.sizeRatio;
      const scale = targetWidth / watermarkImg.width;
      const targetHeight = watermarkImg.height * scale;

      // Calculate positions
      const marginPx = canvas.width * settings.margin;
      let x = 0;
      let y = 0;

      switch (settings.position) {
        case 'top-left':
          x = marginPx;
          y = marginPx;
          break;
        case 'top-right':
          x = canvas.width - targetWidth - marginPx;
          y = marginPx;
          break;
        case 'bottom-left':
          x = marginPx;
          y = canvas.height - targetHeight - marginPx;
          break;
        case 'bottom-right':
          x = canvas.width - targetWidth - marginPx;
          y = canvas.height - targetHeight - marginPx;
          break;
      }

      // Draw watermark
      ctx.globalAlpha = settings.opacity;
      ctx.drawImage(watermarkImg, x, y, targetWidth, targetHeight);
      ctx.globalAlpha = 1.0; // Reset
    } catch (err) {
      console.error("Error drawing watermark:", err);
    }
  };

  const processAndDownloadAll = async () => {
    if (photos.length === 0 || !config.watermarkImage) return;
    
    setIsProcessing(true);
    
    // Create an offscreen canvas for processing full resolution images
    const canvas = document.createElement('canvas');
    
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      setProcessStatus(`Processando ${i + 1}/${photos.length}...`);
      
      await drawWatermark(canvas, photo, config.watermarkImage, config);
      
      // Convert to blob
      const blob = await new Promise<Blob | null>(resolve => {
        // Keep original format if possible, default to jpeg
        const type = photo.type === 'image/png' ? 'image/png' : 'image/jpeg';
        canvas.toBlob(b => resolve(b), type, 0.92);
      });
      
      if (blob) {
        // Trigger download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        // Generate filename
        const extMatch = photo.name.match(/\.([^.]+)$/);
        const ext = extMatch ? extMatch[1] : 'jpg';
        const nameWithoutExt = photo.name.replace(/\.[^.]+$/, '');
        a.download = `${nameWithoutExt}_watermark.${ext}`;
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Add a small delay between downloads to prevent browser blocking
        if (i < photos.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 600));
        }
      }
    }
    
    setIsProcessing(false);
    setProcessStatus("");
  };

  return {
    photos,
    config,
    isProcessing,
    processStatus,
    addPhotos,
    removePhoto,
    updateConfig,
    drawWatermark,
    processAndDownloadAll
  };
}
