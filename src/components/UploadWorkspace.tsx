import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, X, Trash2, Images } from 'lucide-react';
import type { MangaImage } from '../types';

interface Props {
  images: MangaImage[];
  addImages: (files: File[]) => void;
  removeImage: (index: number) => void;
  clearAll: () => void;
}

export function UploadWorkspace({ images, addImages, removeImage, clearAll }: Props) {
  const onDrop = useCallback((accepted: File[]) => addImages(accepted), [addImages]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': [], 'image/png': [], 'image/webp': [] },
    multiple: true,
  } as any);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Images className="w-5 h-5 text-emerald-500" />
          <h2 className="font-display text-2xl uppercase tracking-tight text-black">Panel Manga</h2>
        </div>
        <span className="font-mono text-xs font-bold text-zinc-500 bg-white border-[3px] border-black px-3 py-1">
          {images.length} FILE
        </span>
      </div>

      <div
        {...getRootProps()}
        className={`border-[3px] border-dashed p-8 flex flex-col items-center justify-center text-center gap-4 cursor-pointer transition-all duration-200 rounded-2xl
          ${isDragActive ? 'border-emerald-500 bg-emerald-400/10' : 'border-zinc-300 bg-white active:bg-zinc-50'}`}
      >
        <input {...getInputProps()} />
        <div className={`p-5 rounded-full border-[3px] border-black transition-all ${isDragActive ? 'bg-emerald-400 text-black scale-110' : 'bg-black text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'}`}>
          <Upload className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <p className="font-display text-xl uppercase tracking-tight text-black">
            {isDragActive ? 'Lepas di sini' : 'Tap untuk upload'}
          </p>
          <p className="font-mono text-[11px] text-zinc-400 uppercase tracking-[0.2em] font-bold">
            JPG • PNG • WEBP
          </p>
        </div>
      </div>

      {images.length > 0 && (
        <button
          onClick={clearAll}
          className="w-full flex items-center justify-center gap-2 font-mono text-xs text-red-500 font-bold uppercase tracking-[0.2em] py-3 border-[3px] border-black bg-white active:bg-red-500 active:text-white transition-colors"
        >
          <Trash2 className="w-4 h-4" /> Hapus Semua
        </button>
      )}

      {images.length === 0 ? (
        <div className="py-16 text-center font-mono text-zinc-400 uppercase tracking-[0.2em] text-xs border-[3px] border-dashed border-zinc-200 rounded-2xl">
          Belum ada panel.<br />Upload dulu untuk mulai.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <AnimatePresence>
            {images.map((img, i) => (
              <motion.div
                key={img.preview}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="relative aspect-[3/4] border-[3px] border-black bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              >
                <img src={img.preview} alt={`Panel ${i + 1}`} className="w-full h-full object-cover" />
                <button
                  onClick={() => removeImage(i)}
                  aria-label={`Hapus panel ${i + 1}`}
                  className="absolute top-1 right-1 bg-white border-2 border-black text-black p-1 active:bg-red-500 active:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="absolute bottom-1 left-1 bg-black text-white text-[8px] px-1.5 py-0.5 font-mono">
                  #{i + 1}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
