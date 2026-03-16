import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, Image as ImageIcon, Download, Trash2,
  Loader2, ChevronDown, ChevronUp, Droplets,
  SlidersHorizontal, Eye, Sparkles,
} from "lucide-react";
import { useWatermark, Position, FILTERS, FilterId } from "@/hooks/use-watermark";
import { fileToImage } from "@/lib/utils";
import { cn } from "@/lib/utils";
import logoColorido from "@assets/pascom_logo_colorido_1773623927342.png";
import logoBranco from "@assets/pascom_logo_branco_1773623930112.png";
import logoPreto from "@assets/pascom_logo_preto_1773623934021.png";

const PRESETS = [
  { id: "colorido", label: "Colorido", src: logoColorido, bg: "bg-white" },
  { id: "branco",   label: "Branco",   src: logoBranco,   bg: "bg-slate-700" },
  { id: "preto",    label: "Preto",    src: logoPreto,    bg: "bg-white" },
] as const;

async function urlToFile(url: string, filename: string): Promise<File> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || "image/png" });
}

type StepId = "fotos" | "filtros" | "marca" | "ajustes" | "preview";

const positions: { id: Position; label: string }[] = [
  { id: "top-left",     label: "↖ Sup. Esq."  },
  { id: "top-right",    label: "↗ Sup. Dir."  },
  { id: "bottom-left",  label: "↙ Inf. Esq."  },
  { id: "bottom-right", label: "↘ Inf. Dir."  },
];

/** Renders a small thumbnail with the filter applied via Canvas */
function FilterThumb({ file, filterId }: { file: File; filterId: FilterId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    fileToImage(file).then((img) => {
      // Draw at low res for thumbnail speed
      const W = 120, H = Math.round(img.height / img.width * 120);
      canvas.width = W; canvas.height = H;
      ctx.drawImage(img, 0, 0, W, H);

      // Apply pixel filter
      if (filterId !== 'original') {
        const d = ctx.getImageData(0, 0, W, H);
        const px = d.data;
        for (let i = 0; i < px.length; i += 4) {
          let r = px[i], g = px[i + 1], b = px[i + 2];
          if (filterId === 'dourado') {
            r = Math.min(255, r * 1.15 + 20);
            g = Math.min(255, g * 1.05 + 8);
            b = Math.max(0, b * 0.82 - 10);
          } else if (filterId === 'suave') {
            const gr = 0.299 * r + 0.587 * g + 0.114 * b;
            r = Math.min(255, r * 0.75 + gr * 0.25 + 25);
            g = Math.min(255, g * 0.75 + gr * 0.25 + 25);
            b = Math.min(255, b * 0.75 + gr * 0.25 + 28);
          } else if (filterId === 'sepia') {
            const nr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
            const ng = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
            const nb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
            r = nr; g = ng; b = nb;
          } else if (filterId === 'pb') {
            const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
            r = g = b = lum;
          } else if (filterId === 'fosco') {
            r = Math.min(255, r * 0.85 + 30);
            g = Math.min(255, g * 0.85 + 28);
            b = Math.min(255, b * 0.88 + 35);
          }
          px[i] = r; px[i + 1] = g; px[i + 2] = b;
        }
        ctx.putImageData(d, 0, 0);
      }
    });
  }, [file, filterId]);

  return <canvas ref={canvasRef} className="w-full h-full object-cover" />;
}

export default function Home() {
  const {
    photos, config, isProcessing, processStatus,
    addPhotos, removePhoto, updateConfig, drawWatermark, processAndDownloadAll,
  } = useWatermark();

  const [openStep, setOpenStep] = useState<StepId>("fotos");
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [loadingPreset, setLoadingPreset] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const applyPreset = useCallback(async (preset: typeof PRESETS[number]) => {
    setLoadingPreset(preset.id);
    try {
      const file = await urlToFile(preset.src, `pascom_logo_${preset.id}.png`);
      updateConfig({ watermarkImage: file });
      setSelectedPreset(preset.id);
    } finally {
      setLoadingPreset(null);
    }
  }, [updateConfig]);

  // Re-draw when preview step is open AND any relevant state changes.
  // Delay allows the accordion animation to finish and canvas to mount in DOM.
  useEffect(() => {
    if (openStep !== "preview") return;
    if (photos.length === 0) return;
    const timer = setTimeout(() => {
      if (canvasRef.current) {
        drawWatermark(canvasRef.current, photos[0], config.watermarkImage, config);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [photos, config, drawWatermark, openStep]);

  const onDropPhotos = useCallback((f: File[]) => { addPhotos(f); }, [addPhotos]);
  const onDropWatermark = useCallback((f: File[]) => {
    if (f.length > 0) {
      updateConfig({ watermarkImage: f[0] });
      setSelectedPreset(null);
    }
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

  const canDownload = photos.length > 0;
  const toggle = (id: StepId) => setOpenStep(prev => prev === id ? "fotos" : id);

  return (
    <div className="min-h-screen bg-background flex flex-col" style={{ paddingBottom: "88px" }}>

      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b border-border">
        <div className="flex items-center gap-3 px-4 h-14 max-w-2xl mx-auto w-full">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base font-bold text-foreground leading-tight truncate">PASCOM</p>
            <p className="text-[10px] text-muted-foreground leading-tight">Editor de Fotos</p>
          </div>
          {photos.length > 0 && (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full flex-shrink-0">
              {photos.length} foto{photos.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </header>

      {/* Accordion Steps */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-3 py-3 space-y-2">

        {/* ─── STEP 1 — Fotos ─── */}
        <Step
          id="fotos" open={openStep === "fotos"} onToggle={() => toggle("fotos")}
          icon={<ImageIcon className="w-4 h-4" />} label="Suas Fotos"
          badge={photos.length > 0 ? `${photos.length}` : undefined} done={photos.length > 0}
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
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }} className="overflow-hidden"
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
                      key={`${photo.name}-${index}`} layout
                      initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="relative aspect-square rounded-xl overflow-hidden bg-muted"
                    >
                      <img src={URL.createObjectURL(photo)} alt={photo.name} className="w-full h-full object-cover" />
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

        {/* ─── STEP 2 — Filtros ─── */}
        <Step
          id="filtros" open={openStep === "filtros"} onToggle={() => toggle("filtros")}
          icon={<Sparkles className="w-4 h-4" />} label="Filtro de Foto"
          badge={config.filter !== 'original' ? FILTERS.find(f => f.id === config.filter)?.label : undefined}
          done={config.filter !== 'original'}
        >
          {photos.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Adicione fotos primeiro para ver os filtros</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {FILTERS.map((f) => {
                const selected = config.filter === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => updateConfig({ filter: f.id })}
                    className={cn(
                      "flex flex-col rounded-2xl overflow-hidden border-2 transition-all active:scale-95",
                      selected ? "border-primary shadow-md shadow-primary/20" : "border-border"
                    )}
                  >
                    {/* Thumbnail */}
                    <div className="aspect-square w-full overflow-hidden bg-muted relative">
                      <FilterThumb file={photos[0]} filterId={f.id} />
                      {selected && (
                        <div className="absolute inset-0 flex items-end justify-end p-1">
                          <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>
                    {/* Label */}
                    <div className={cn(
                      "px-1 py-1.5 text-center",
                      selected ? "bg-primary/5" : "bg-background"
                    )}>
                      <p className={cn("text-[11px] font-semibold leading-tight", selected ? "text-primary" : "text-foreground")}>
                        {f.emoji} {f.label}
                      </p>
                      <p className="text-[9px] text-muted-foreground mt-0.5 leading-tight">{f.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Step>

        {/* ─── STEP 3 — Marca D'Água ─── */}
        <Step
          id="marca" open={openStep === "marca"} onToggle={() => toggle("marca")}
          icon={<Droplets className="w-4 h-4" />} label="Marca D'Água"
          done={!!config.watermarkImage}
          badge={config.watermarkImage ? "✓" : "opcional"}
        >
          {/* Presets */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Sugestões de Logo PASCOM
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((preset) => {
                const isSelected = selectedPreset === preset.id && !!config.watermarkImage;
                const isLoading = loadingPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => applyPreset(preset)}
                    disabled={isLoading}
                    className={cn(
                      "flex flex-col rounded-2xl border-2 overflow-hidden transition-all active:scale-95",
                      isSelected
                        ? "border-primary shadow-md shadow-primary/20"
                        : "border-border hover:border-primary/40"
                    )}
                  >
                    <div className={cn("w-full flex items-center justify-center p-3 relative", preset.bg)} style={{ aspectRatio: "1/1" }}>
                      {isLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      ) : (
                        <img src={preset.src} alt={preset.label} className="w-full h-full object-contain" />
                      )}
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className={cn("py-1.5 text-center text-[11px] font-semibold", isSelected ? "bg-primary/5 text-primary" : "bg-background text-muted-foreground")}>
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">ou envie a sua</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Custom upload */}
          <div
            {...getWmProps()}
            className={cn(
              "border-2 border-dashed rounded-2xl cursor-pointer transition-all active:scale-[0.98] overflow-hidden",
              isDragWm ? "border-primary bg-primary/5" : "border-border bg-muted/30",
              config.watermarkImage && !selectedPreset ? "border-solid" : ""
            )}
          >
            <input {...getWmInputProps()} />
            {config.watermarkImage && !selectedPreset ? (
              <div className="relative flex items-center justify-center p-4" style={{ minHeight: 80 }}>
                <img
                  src={URL.createObjectURL(config.watermarkImage)}
                  alt="Watermark"
                  className="max-h-20 max-w-full object-contain drop-shadow"
                />
                <div className="absolute inset-0 bg-background/70 opacity-0 active:opacity-100 flex items-center justify-center transition-opacity rounded-2xl">
                  <span className="text-sm font-semibold">Trocar imagem</span>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center">
                <UploadCloud className="w-7 h-7 mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs font-medium text-foreground">Toque para enviar logo personalizada</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">PNG, SVG ou JPG</p>
              </div>
            )}
          </div>

          {config.watermarkImage && (
            <button
              onClick={() => { updateConfig({ watermarkImage: null }); setSelectedPreset(null); }}
              className="w-full text-xs text-destructive font-medium py-2 active:opacity-70"
            >
              Remover marca d'água
            </button>
          )}
        </Step>

        {/* ─── STEP 4 — Ajustes ─── */}
        <Step
          id="ajustes" open={openStep === "ajustes"} onToggle={() => toggle("ajustes")}
          icon={<SlidersHorizontal className="w-4 h-4" />} label="Posição e Ajustes"
          done={false}
        >
          {config.watermarkImage ? (
            <>
              {/* Position */}
              <div className="space-y-2 mb-5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Posição da Marca</p>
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

              <div className="space-y-3 mb-5">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Transparência</p>
                  <span className="text-sm font-bold text-primary">{Math.round(config.opacity * 100)}%</span>
                </div>
                <input type="range" min="0" max="1" step="0.05" value={config.opacity}
                  onChange={(e) => updateConfig({ opacity: parseFloat(e.target.value) })}
                  className="w-full h-2 accent-primary" />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tamanho</p>
                  <span className="text-sm font-bold text-primary">{Math.round(config.sizeRatio * 100)}%</span>
                </div>
                <input type="range" min="0.05" max="0.5" step="0.01" value={config.sizeRatio}
                  onChange={(e) => updateConfig({ sizeRatio: parseFloat(e.target.value) })}
                  className="w-full h-2 accent-primary" />
              </div>
            </>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <Droplets className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Adicione uma marca d'água para configurar os ajustes</p>
            </div>
          )}
        </Step>

        {/* ─── STEP 5 — Preview ─── */}
        <Step
          id="preview" open={openStep === "preview"} onToggle={() => toggle("preview")}
          icon={<Eye className="w-4 h-4" />} label="Pré-visualização"
          done={false}
        >
          <div
            className="w-full rounded-2xl bg-muted/50 border border-border overflow-hidden flex items-center justify-center"
            style={{ minHeight: 200, maxHeight: 400 }}
          >
            {photos.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground">
                <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Adicione fotos para ver a prévia</p>
              </div>
            ) : (
              <canvas ref={canvasRef} style={{ maxWidth: "100%", maxHeight: 400, display: "block" }} />
            )}
          </div>
          {photos.length > 0 && (
            <p className="text-[10px] text-muted-foreground text-center pt-1">
              Pré-visualização da primeira foto
            </p>
          )}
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
            <><Loader2 className="w-5 h-5 animate-spin" />{processStatus || "Processando..."}</>
          ) : (
            <>
              <Download className="w-5 h-5" />
              {canDownload
                ? `Exportar${photos.length > 1 ? ` ${photos.length} Fotos` : " Foto"}`
                : "Adicione fotos para começar"}
            </>
          )}
        </button>
      </div>

      {/* Processing overlay */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
              className="bg-card border border-border rounded-t-3xl w-full max-w-2xl p-8 text-center space-y-5"
            >
              <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                <motion.div
                  animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full"
                />
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-bold text-lg text-foreground">Processando imagens</p>
                <p className="text-muted-foreground text-sm mt-1">{processStatus}</p>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary rounded-full"
                  initial={{ width: "0%" }} animate={{ width: "100%" }}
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

/* ─── Accordion Step ─── */
function Step({
  open, onToggle, icon, label, badge, done, children,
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
        {open
          ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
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
            <div className="px-4 pb-5 space-y-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
