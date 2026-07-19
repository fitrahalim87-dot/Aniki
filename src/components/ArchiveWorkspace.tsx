import { motion, AnimatePresence } from 'motion/react';
import { History, Trash2, FolderOpen } from 'lucide-react';
import type { HistoryEntry } from '../types';

interface Props {
  history: HistoryEntry[];
  onOpen: (item: HistoryEntry) => void;
  onDelete: (id: string) => void;
}

export function ArchiveWorkspace({ history, onOpen, onDelete }: Props) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <History className="w-5 h-5 text-emerald-500" />
        <h2 className="font-display text-2xl uppercase tracking-tight text-black">Arsip Naskah</h2>
      </div>

      {history.length === 0 ? (
        <div className="py-16 text-center font-mono text-zinc-400 uppercase tracking-[0.2em] text-xs border-[3px] border-dashed border-zinc-200 rounded-2xl">
          Belum ada arsip.<br />Naskah yang kamu buat akan tersimpan di sini.
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {history.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="brutal-card p-3 rounded-xl flex gap-3"
              >
                <div className="w-16 h-20 border-[3px] border-black bg-zinc-100 shrink-0 overflow-hidden">
                  <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col">
                  <h3 className="font-display text-lg uppercase truncate text-black leading-none tracking-tight">
                    {item.title}
                  </h3>
                  <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider mt-1">
                    {item.chapter}
                  </p>
                  <p className="font-mono text-[10px] text-zinc-400 mt-0.5">{item.date}</p>
                  <div className="flex gap-2 mt-auto pt-2">
                    <button
                      onClick={() => onOpen(item)}
                      className="flex-1 flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider border-[3px] border-black bg-white text-black py-2 active:bg-emerald-400 transition-colors"
                    >
                      <FolderOpen className="w-4 h-4" /> Buka
                    </button>
                    <button
                      onClick={() => onDelete(item.id)}
                      aria-label="Hapus arsip"
                      className="w-10 flex items-center justify-center border-[3px] border-black bg-white text-zinc-400 active:text-red-500 active:bg-zinc-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
