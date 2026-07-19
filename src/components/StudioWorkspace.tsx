import { motion } from 'motion/react';
import { Loader2, Sparkles, Copy, FileDown, Check, X, Images, KeyRound, RefreshCw } from 'lucide-react';

interface Props {
  imagesCount: number;
  apiConnected: boolean;
  loading: boolean;
  recap: string | null;
  title: string;
  chapter: string;
  copied: boolean;
  onGenerate: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onReset: () => void;
  onGoUpload: () => void;
  onOpenApi: () => void;
}

export function StudioWorkspace({
  imagesCount,
  apiConnected,
  loading,
  recap,
  title,
  chapter,
  copied,
  onGenerate,
  onCopy,
  onDownload,
  onReset,
  onGoUpload,
  onOpenApi,
}: Props) {
  const ready = imagesCount > 0 && apiConnected;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center text-center gap-6 py-24">
        <Loader2 className="w-16 h-16 animate-spin text-emerald-500" />
        <div className="space-y-2">
          <p className="font-display text-2xl uppercase text-black">Membuat Naskah...</p>
          <p className="font-mono text-[11px] text-zinc-400 uppercase tracking-[0.2em] animate-pulse">
            Menganalisa panel manga
          </p>
        </div>
      </div>
    );
  }

  if (recap) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl uppercase tracking-tight text-black">Hasil Naskah</h2>
          <button
            onClick={onReset}
            className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-black border-[3px] border-black bg-white px-3 py-2 active:bg-emerald-400 transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Baru
          </button>
        </div>

        <div className="brutal-card p-5 rounded-xl">
          <div className="pb-3 mb-4 border-b-[3px] border-dashed border-zinc-200">
            <p className="font-display text-xl uppercase italic text-black tracking-tight break-words leading-tight">
              {title || 'Tanpa Judul'}
              <span className="text-emerald-500 not-italic mx-2">/</span>
              <span className="opacity-40">{chapter || 'N/A'}</span>
            </p>
          </div>
          <div className="text-zinc-800 font-sans text-base leading-relaxed whitespace-pre-wrap selection:bg-black selection:text-emerald-400">
            {recap}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onCopy}
            className={`flex items-center justify-center gap-2 font-display text-base uppercase py-4 border-[3px] border-black transition-all
              ${copied ? 'bg-emerald-400 text-black' : 'bg-white text-black active:bg-zinc-100'}`}
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            {copied ? 'Tersalin' : 'Salin'}
          </button>
          <button
            onClick={onDownload}
            className="flex items-center justify-center gap-2 font-display text-base uppercase py-4 border-[3px] border-black bg-black text-white active:translate-x-[3px] active:translate-y-[3px] transition-all"
          >
            <FileDown className="w-5 h-5" /> Unduh
          </button>
        </div>
      </motion.div>
    );
  }

  // Idle / ready state
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-emerald-500" />
        <h2 className="font-display text-2xl uppercase tracking-tight text-black">Studio Generate</h2>
      </div>

      <div className="space-y-3">
        <ChecklistRow
          ok={imagesCount > 0}
          icon={Images}
          label="Panel Manga"
          value={imagesCount > 0 ? `${imagesCount} file siap` : 'Belum ada panel'}
          onClick={onGoUpload}
        />
        <ChecklistRow
          ok={apiConnected}
          icon={KeyRound}
          label="API Key Gemini"
          value={apiConnected ? 'Terhubung' : 'Belum diatur'}
          onClick={onOpenApi}
        />
      </div>

      <button
        disabled={!ready}
        onClick={onGenerate}
        className="brutal-button w-full flex items-center justify-center gap-3 py-6 text-xl uppercase rounded-xl"
      >
        Buat Naskah
        <Sparkles className="w-6 h-6" />
      </button>

      {!ready && (
        <p className="text-center font-mono text-[11px] text-zinc-400 uppercase tracking-[0.15em] leading-relaxed">
          Lengkapi panel &amp; API key dulu ya untuk mengaktifkan tombol.
        </p>
      )}
    </div>
  );
}

function ChecklistRow({
  ok,
  icon: Icon,
  label,
  value,
  onClick,
}: {
  ok: boolean;
  icon: typeof Images;
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 p-4 border-[3px] border-black bg-white active:bg-zinc-50 transition-colors text-left"
    >
      <div className={`p-2.5 border-[3px] border-black ${ok ? 'bg-emerald-400' : 'bg-zinc-100'}`}>
        <Icon className="w-5 h-5 text-black" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-display text-base uppercase tracking-tight text-black leading-none">{label}</p>
        <p className="font-mono text-[11px] text-zinc-500 mt-1 truncate">{value}</p>
      </div>
      <div className={`shrink-0 w-8 h-8 flex items-center justify-center border-[3px] border-black ${ok ? 'bg-emerald-400 text-black' : 'bg-white text-red-500'}`}>
        {ok ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
      </div>
    </button>
  );
}
