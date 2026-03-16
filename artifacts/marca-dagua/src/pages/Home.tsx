import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, Image as ImageIcon, X, Download, LayoutTemplate, Settings2, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useWatermark, Position } from "@/hooks/use-watermark";
import { cn } from "@/lib/utils";

export default function Home() {
  const {
    photos,
    config,
    isProcessing,
    processStatus,
    addPhotos,
    removePhoto,
    updateConfig,
    drawWatermark,
    processAndDownloadAll
  } = useWatermark();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Re-draw preview when photos or config changes
  useEffect(() => {
    if (photos.length > 0 && config.watermarkImage && canvasRef.current) {
      drawWatermark(canvasRef.current, photos[0], config.watermarkImage, config);
    }
  }, [photos, config, drawWatermark]);

  // Dropzone for main photos
  const onDropPhotos = useCallback((acceptedFiles: File[]) => {
    addPhotos(acceptedFiles);
  }, [addPhotos]);

  const { getRootProps: getPhotosRootProps, getInputProps: getPhotosInputProps, isDragActive: isPhotosDragActive } = useDropzone({
    onDrop: onDropPhotos,
    accept: {
      'image/jpeg': ['.jpeg', '.jpg'],
      'image/png': ['.png'],
      'image/webp': ['.webp']
    }
  });

  // Dropzone for watermark
  const onDropWatermark = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      updateConfig({ watermarkImage: acceptedFiles[0] });
    }
  }, [updateConfig]);

  const { getRootProps: getWmRootProps, getInputProps: getWmInputProps, isDragActive: isWmDragActive } = useDropzone({
    onDrop: onDropWatermark,
    accept: {
      'image/png': ['.png'],
      'image/svg+xml': ['.svg'],
      'image/jpeg': ['.jpg', '.jpeg']
    },
    maxFiles: 1
  });

  const positions: { id: Position, label: string, classes: string }[] = [
    { id: 'top-left', label: 'Superior Esq.', classes: 'items-start justify-start' },
    { id: 'top-right', label: 'Superior Dir.', classes: 'items-start justify-end' },
    { id: 'bottom-left', label: 'Inferior Esq.', classes: 'items-end justify-start' },
    { id: 'bottom-right', label: 'Inferior Dir.', classes: 'items-end justify-end' },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <LayoutTemplate className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold font-display text-foreground">
              Marca D'Água
            </h1>
          </div>
          <Button
            onClick={processAndDownloadAll}
            disabled={photos.length === 0 || !config.watermarkImage || isProcessing}
            size="sm"
            className="hidden sm:flex"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Download className="w-4 h-4 mr-2" />
            )}
            Aplicar e Baixar
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Uploads */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-4 text-foreground flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-muted-foreground" />
                Suas Fotos
              </h2>
              
              <div 
                {...getPhotosRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 group",
                  isPhotosDragActive 
                    ? "border-primary bg-primary/5 shadow-inner" 
                    : "border-border hover:border-primary/50 hover:bg-muted/50"
                )}
              >
                <input {...getPhotosInputProps()} />
                <div className="w-16 h-16 mx-auto mb-4 bg-secondary rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-8 h-8 text-primary" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Arraste suas fotos aqui
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  PNG, JPG ou WebP
                </p>
                <Button variant="secondary" size="sm" className="mt-6 pointer-events-none">
                  Selecionar Arquivos
                </Button>
              </div>
            </div>

            {/* Thumbnail Grid */}
            <AnimatePresence>
              {photos.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      {photos.length} foto{photos.length !== 1 && 's'} adicionada{photos.length !== 1 && 's'}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => photos.forEach((_, i) => removePhoto(0))} className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8">
                      Limpar tudo
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-3">
                    {photos.map((photo, index) => (
                      <motion.div
                        layout
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        key={`${photo.name}-${index}`}
                        className="relative aspect-square rounded-xl overflow-hidden group bg-muted border border-border"
                      >
                        <img 
                          src={URL.createObjectURL(photo)} 
                          alt={photo.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button 
                            onClick={() => removePhoto(index)}
                            className="p-2 bg-destructive text-white rounded-full hover:scale-110 transition-transform shadow-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: Settings & Preview */}
          <div className="lg:col-span-7 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-muted-foreground" />
                  Configuração da Marca
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Watermark Upload */}
                <div className="space-y-4">
                  <label className="text-sm font-semibold text-foreground">Sua Logomarca</label>
                  <div 
                    {...getWmRootProps()} 
                    className={cn(
                      "border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all",
                      isWmDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/30",
                      config.watermarkImage ? "bg-muted/30 border-solid" : ""
                    )}
                  >
                    <input {...getWmInputProps()} />
                    {config.watermarkImage ? (
                      <div className="relative aspect-[2/1] w-full flex items-center justify-center p-2">
                        <img 
                          src={URL.createObjectURL(config.watermarkImage)} 
                          alt="Watermark preview" 
                          className="max-w-full max-h-full object-contain drop-shadow-md"
                        />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 bg-background/80 transition-opacity rounded-lg">
                          <span className="text-sm font-medium">Trocar Imagem</span>
                        </div>
                      </div>
                    ) : (
                      <div className="py-4">
                        <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                        <span className="text-sm text-muted-foreground">Clique para enviar logo (PNG)</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm font-medium">
                      <label>Opacidade</label>
                      <span className="text-primary">{Math.round(config.opacity * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" max="1" step="0.05" 
                      value={config.opacity}
                      onChange={(e) => updateConfig({ opacity: parseFloat(e.target.value) })}
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between text-sm font-medium">
                      <label>Tamanho</label>
                      <span className="text-primary">{Math.round(config.sizeRatio * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0.05" max="0.5" step="0.01" 
                      value={config.sizeRatio}
                      onChange={(e) => updateConfig({ sizeRatio: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>

                {/* Position grid (full width below) */}
                <div className="md:col-span-2 space-y-3">
                  <label className="text-sm font-semibold text-foreground">Posição</label>
                  <div className="grid grid-cols-2 gap-3 max-w-sm">
                    {positions.map((pos) => (
                      <button
                        key={pos.id}
                        onClick={() => updateConfig({ position: pos.id })}
                        className={cn(
                          "relative h-16 rounded-xl border-2 transition-all p-2 flex flex-col",
                          pos.classes,
                          config.position === pos.id 
                            ? "border-primary bg-primary/5 text-primary shadow-sm" 
                            : "border-border bg-background hover:bg-muted text-muted-foreground"
                        )}
                      >
                        <div className={cn(
                          "w-2.5 h-2.5 rounded-full flex-shrink-0",
                          config.position === pos.id ? "bg-primary" : "bg-muted-foreground/30"
                        )} />
                        <span className={cn(
                          "absolute bottom-1.5 left-0 right-0 text-center text-[10px] font-medium leading-tight",
                          config.position === pos.id ? "text-primary" : "text-muted-foreground"
                        )}>
                          {pos.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

              </CardContent>
            </Card>

            {/* Preview Area */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-muted-foreground" />
                Pré-visualização
              </h2>
              
              <div 
                ref={containerRef}
                className="w-full aspect-video md:aspect-[4/3] rounded-2xl border border-border/50 bg-secondary/50 overflow-hidden flex items-center justify-center relative shadow-inner"
              >
                {photos.length === 0 || !config.watermarkImage ? (
                  <div className="text-center p-6 text-muted-foreground flex flex-col items-center">
                    <ImageIcon className="w-12 h-12 mb-3 opacity-20" />
                    <p className="text-sm max-w-xs">
                      Faça o upload de fotos e de uma marca d'água para ver a prévia aqui.
                    </p>
                  </div>
                ) : (
                  <canvas 
                    ref={canvasRef}
                    className="max-w-full max-h-full object-contain drop-shadow-xl"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Action Bar for Mobile */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/90 backdrop-blur-xl border-t border-border sm:hidden z-20">
        <Button
          onClick={processAndDownloadAll}
          disabled={photos.length === 0 || !config.watermarkImage || isProcessing}
          size="lg"
          className="w-full"
        >
          {isProcessing ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <Download className="w-5 h-5 mr-2" />
          )}
          Aplicar e Baixar Todas
        </Button>
      </div>

      {/* Processing Overlay */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-card border border-border rounded-2xl shadow-xl p-8 max-w-sm w-full text-center space-y-6"
            >
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full"
                ></motion.div>
                <ImageIcon className="w-8 h-8 text-primary" />
              </div>
              
              <div>
                <h3 className="text-xl font-display font-bold text-foreground">Processando Imagens</h3>
                <p className="text-muted-foreground mt-2 font-medium">{processStatus}</p>
              </div>

              <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-primary"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: photos.length * 0.6, ease: "linear" }}
                />
              </div>
              
              <p className="text-xs text-muted-foreground mt-4">
                Por favor, não feche esta janela até que todos os downloads sejam concluídos.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
