import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, Image as ImageIcon, Download, Trash2,
  Loader2, ChevronDown, ChevronUp, Droplets, SlidersHorizontal, Eye
} from "lucide-react";
import { useWatermark, Position } from "@/hooks/use-watermark";
import { cn } from "@/lib/utils";

type StepId = "fotos" | "marca" | "ajustes" | "preview";

const STEPS: { id: StepId; label: string; icon: React.ReactNode }[] = [
  { id: "fotos",   label: "1. Suas Fotos",      icon: <ImageIcon className="w-4 h-4" /> },
  { id: "marca",   label: "2. Marca D'Água",    icon: <Droplets className="w-4 h-4" /> },
  { id: "ajustes", label: "3. Ajustes",          icon: <SlidersHorizontal className="w-4 h-4" /> },
  { id: "preview", label: "4. Pré-visualização", icon: <Eye className="w-4 h-4" /> },
];

const positions: { id: Position; label: string; gridArea: string }[] = [
  { id: "top-left",     label: "↖ Sup. Esq.",  gridArea: "top-left" },
  { id: "top-right",    label: "↗ Sup. Dir.",  gridArea: "top-right" },
  { id: "bottom-left",  label: "↙ Inf. Esq.",  gridArea: "bottom-left" },
  { id: "bottom-right", label: "↘ Inf. Dir.",  gridArea: "bottom-right" },
];

export default function Home() {
  const {
    photos, config, isProcessing, processStatus,
    addPhotos, removePhoto, updateConfig, drawWatermark, processAndDownloadAll,
  } = useWatermark();

  const [openStep, setOpenStep] = useState<StepId>("fotos");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (photos.length > 0 && config.watermarkImage && canvasRef.current) {
      drawWatermark(canvasRef.current, photos[0], config.watermarkImage, config);
    }
  }, [photos, config, drawWatermark]);

  const onDropPhotos = useCallback((f: File[]) => { addPhotos(f); }, [addPhotos]);
  const onDropWatermark = useCallback((f: File[]) => {
    if (f.length > 0) updateConfig({ watermarkImage: f[0] });
  }, [updateConfig]);

  const { getRootProps: getPhotoProps, getInputProps: getPhotoInputProps, isDragActive: isDragPhoto } = useDropzone({
    onDrop: onDropPhotos,
    accept: { "image/jpeg": [".jpeg", ".jpg"], "image/png": [".png"], "image/webp": [".webp"] },
  });

  const { getRootProps: getWmProps, getInputProps: getWmInputProps, isDragActive: isDragWm } = useDropzone({
    onDrop: onDropWatermark,
    accept: { "image/png": [".png"], "image/svg+xml": [".svg"], "image/jpeg": [".jpg", ".jpeg"] },
    maxFiles: 1,
  });

  const canDownload = photos.length > 0 && !!config.watermarkImage;

  const toggle = (id: StepId) => setOpenStep(prev => prev === id ? "fotos" : id);

  return (
    <div className="min-h-screen bg-background flex flex-col" style={{ paddingBottom: "88px" }}>

      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="flex items-center gap-3 px-4 h-14 max-w-2xl mx-auto w-full">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-foreground flex-1">Marca D'Água</h1>
          {photos.length > 0 && (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
              {photos.length} foto{photos.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </header>

      {/* Accordion Steps */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-3 py-3 space-y-2">

        {/* STEP 1 — Fotos */}
        <Step
          id="fotos"
          open={openStep === "fotos"}
          onToggle={() => toggle("fotos")}
          icon={<ImageIcon className="w-4 h-4" />}
          label="Suas Fotos"
          badge={photos.length > 0 ? `${photos.length}` : undefined}
          done={photos.length > 0}
        >
          <div
            {...getPhotoProps()}
            className={cn(
              "border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all active:scale-[0.98]",
              isDragPhoto ? "border-primary bg-primary/5" : "border-border bg-muted/30"
            )}
          >
            <input {...getPhotoInputProps()} />
            <UploadCloud className="w-10 h-10 mx-auto mb-3 text-primary" />
            <p className="font-semibold text-sm text-foreground">Toque para selecionar</p>
            <p className="text-xs text-muted-foreground mt-1">PNG, JPG ou WebP</p>
          </div>

          <AnimatePresence>
            {photos.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center justify-between pt-3 pb-1">
                  <span className="text-xs text-muted-foreground font-medium">
                    {photos.length} foto{photos.length !== 1 ? "s" : ""}
                  </span>
                  <button
                    onClick={() => { for (let i = photos.length - 1; i >= 0; i--) removePhoto(i); }}
                    className="text-xs text-destructive font-medium px-2 py-1 rounded-lg active:bg-destructive/10"
                  >
                    Limpar tudo
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-1">
                  {photos.map((photo, index) => (
                    <motion.div
                      key={`${photo.name}-${index}`}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="relative aspect-square rounded-xl overflow-hidden bg-muted"
                    >
                      <img
                        src={URL.createObjectURL(photo)}
                        alt={photo.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() => removePhoto(index)}
                        className="absolute top-1 right-1 w-6 h-6 bg-black/60 text-white rounded-full flex items-center justify-center"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Step>

        {/* STEP 2 — Marca */}
        <Step
          id="marca"
          open={openStep === "marca"}
          onToggle={() => toggle("marca")}
          icon={<Droplets className="w-4 h-4" />}
          label="Marca D'Água"
          done={!!config.watermarkImage}
          badge={config.watermarkImage ? "✓" : undefined}
        >
          <div
            {...getWmProps()}
            className={cn(
              "border-2 border-dashed rounded-2xl cursor-pointer transition-all active:scale-[0.98] overflow-hidden",
              isDragWm ? "border-primary bg-primary/5" : "border-border bg-muted/30",
              config.watermarkImage ? "border-solid" : ""
            )}
          >
            <input {...getWmInputProps()} />
            {config.watermarkImage ? (
              <div className="relative flex items-center justify-center p-4" style={{ minHeight: 100 }}>
                <img
                  src={URL.createObjectURL(config.watermarkImage)}
                  alt="Watermark"
                  className="max-h-24 max-w-full object-contain drop-shadow"
                />
                <div className="absolute inset-0 bg-background/70 opacity-0 active:opacity-100 flex items-center justify-center transition-opacity rounded-2xl">
                  <span className="text-sm font-semibold">Trocar imagem</span>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center">
                <ImageIcon className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                <p className="font-semibold text-sm text-foreground">Toque para enviar logo</p>
                <p className="text-xs text-muted-foreground mt-1">PNG, SVG ou JPG</p>
              </div>
            )}
          </div>
        </Step>

        {/* STEP 3 — Ajustes */}
        <Step
          id="ajustes"
          open={openStep === "ajustes"}
          onToggle={() => toggle("ajustes")}
          icon={<SlidersHorizontal className="w-4 h-4" />}
          label="Posição e Ajustes"
          done={false}
        >
          {/* Position */}
          <div className="space-y-2 mb-5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Posição</p>
            <div className="grid grid-cols-2 gap-2">
              {positions.map((pos) => (
                <button
                  key={pos.id}
                  onClick={() => updateConfig({ position: pos.id })}
                  className={cn(
                    "h-14 rounded-2xl border-2 font-medium text-sm transition-all active:scale-95",
                    config.position === pos.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground"
                  )}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>

          {/* Opacity */}
          <div className="space-y-3 mb-5">
            <div className="flex justify-between items-center">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Opacidade</p>
              <span className="text-sm font-bold text-primary">{Math.round(config.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0" max="1" step="0.05"
              value={config.opacity}
              onChange={(e) => updateConfig({ opacity: parseFloat(e.target.value) })}
              className="w-full h-2 accent-primary"
            />
          </div>

          {/* Size */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tamanho</p>
              <span className="text-sm font-bold text-primary">{Math.round(config.sizeRatio * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.05" max="0.5" step="0.01"
              value={config.sizeRatio}
              onChange={(e) => updateConfig({ sizeRatio: parseFloat(e.target.value) })}
              className="w-full h-2 accent-primary"
            />
          </div>
        </Step>

        {/* STEP 4 — Preview */}
        <Step
          id="preview"
          open={openStep === "preview"}
          onToggle={() => toggle("preview")}
          icon={<Eye className="w-4 h-4" />}
          label="Pré-visualização"
          done={false}
        >
          <div className="w-full rounded-2xl bg-muted/50 border border-border overflow-hidden flex items-center justify-center" style={{ minHeight: 200 }}>
            {photos.length === 0 || !config.watermarkImage ? (
              <div className="text-center p-8 text-muted-foreground">
                <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Adicione fotos e a logomarca para ver a prévia</p>
              </div>
            ) : (
              <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
            )}
          </div>
        </Step>

      </div>

      {/* Sticky bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-xl border-t border-border px-4 py-3">
        <button
          onClick={processAndDownloadAll}
          disabled={!canDownload || isProcessing}
          className={cn(
            "w-full max-w-2xl mx-auto flex items-center justify-center gap-2 font-bold text-base rounded-2xl h-14 transition-all active:scale-95",
            canDownload && !isProcessing
              ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          )}
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              {processStatus || "Processando..."}
            </>
          ) : (
            <>
              <Download className="w-5 h-5" />
              {canDownload
                ? `Aplicar e Baixar${photos.length > 1 ? ` ${photos.length} Fotos` : ""}`
                : "Adicione fotos e logomarca"}
            </>
          )}
        </button>
      </div>

      {/* Processing overlay */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              className="bg-card border border-border rounded-t-3xl w-full max-w-2xl p-8 text-center space-y-5"
            >
              <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full"
                />
                <ImageIcon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-bold text-lg text-foreground">Processando imagens</p>
                <p className="text-muted-foreground text-sm mt-1">{processStatus}</p>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: photos.length * 0.6, ease: "linear" }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Não feche esta janela até concluir</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Step accordion component ─── */
function Step({
  id, open, onToggle, icon, label, badge, done, children,
}: {
  id: StepId;
  open: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(
      "rounded-2xl border-2 overflow-hidden transition-colors",
      open ? "border-primary/40 bg-card" : "border-border bg-card"
    )}>
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-4 py-4 text-left active:bg-muted/50 transition-colors"
      >
        <span className={cn(
          "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors",
          done ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
        )}>
          {icon}
        </span>
        <span className={cn("flex-1 font-semibold text-sm", done ? "text-foreground" : "text-muted-foreground")}>
          {label}
        </span>
        {badge && (
          <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
        {open ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-5 space-y-3">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
