import { motion, AnimatePresence } from 'motion/react';
import { KeyRound, X, Eye, EyeOff, CheckCircle2, ExternalLink, Trash2 } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  apiKeyInput: string;
  setApiKeyInput: (v: string) => void;
  showApiKey: boolean;
  setShowApiKey: (v: boolean) => void;
  onSave: () => void;
  onClear: () => void;
  saved: boolean;
  hasKey: boolean;
}

export function ApiKeyModal({
  open,
  onClose,
  apiKeyInput,
  setApiKeyInput,
  showApiKey,
  setShowApiKey,
  onSave,
  onClear,
  saved,
  hasKey,
}: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white border-t-[3px] sm:border-[3px] border-black p-6 space-y-6 relative rounded-t-3xl sm:rounded-none max-h-[92%] overflow-y-auto no-scrollbar"
          >
            <div className="w-12 h-1.5 bg-zinc-300 rounded-full mx-auto sm:hidden" />

            <button
              onClick={onClose}
              aria-label="Tutup"
              className="absolute top-5 right-5 bg-white border-[3px] border-black text-black p-1.5 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[3px] active:translate-y-[3px] transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 pt-2">
              <div className="p-3 bg-emerald-400 border-[3px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rotate-[-4deg] shrink-0">
                <KeyRound className="w-7 h-7 text-black" />
              </div>
              <div>
                <h2 className="font-display text-2xl uppercase tracking-tight text-black leading-none">API Key</h2>
                <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-bold mt-1">
                  Gemini AI Integration
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="font-mono text-[11px] uppercase text-zinc-500 font-bold tracking-[0.2em]">
                Masukkan API Key
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="AIza..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="brutal-input w-full pr-14"
                />
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 active:text-black transition-colors"
                  aria-label={showApiKey ? 'Sembunyikan' : 'Tampilkan'}
                >
                  {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-mono text-[11px] text-emerald-700 active:text-black font-bold uppercase tracking-[0.1em] underline underline-offset-4"
              >
                <ExternalLink className="w-4 h-4" /> Dapatkan gratis di Google AI Studio
              </a>
              <p className="font-mono text-[11px] text-zinc-500 leading-relaxed">
                API Key disimpan hanya di HP kamu (localStorage) dan hanya dikirim ke Google Gemini.
              </p>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                onClick={onSave}
                disabled={!apiKeyInput.trim()}
                className="brutal-button flex-1 flex items-center justify-center gap-3 py-4 text-lg"
              >
                <CheckCircle2 className="w-6 h-6" />
                {saved ? 'TERSIMPAN' : 'SIMPAN'}
              </button>
              {hasKey && (
                <button
                  onClick={onClear}
                  aria-label="Hapus API key"
                  className="w-14 flex items-center justify-center border-[3px] border-black bg-white text-red-500 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[3px] active:translate-y-[3px] transition-all"
                >
                  <Trash2 className="w-6 h-6" />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
