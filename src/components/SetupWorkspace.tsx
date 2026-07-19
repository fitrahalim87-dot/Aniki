import { BookOpen, Hash, Type, Clock, Sparkles } from 'lucide-react';
import { LENGTH_TIERS } from '../types';
import type { StyleKey, LengthKey } from '../types';

interface Props {
  title: string;
  setTitle: (v: string) => void;
  chapter: string;
  setChapter: (v: string) => void;
  style: StyleKey;
  setStyle: (v: StyleKey) => void;
  length: LengthKey;
  setLength: (v: LengthKey) => void;
  includeHook: boolean;
  setIncludeHook: (v: boolean) => void;
  includeOutro: boolean;
  setIncludeOutro: (v: boolean) => void;
}

export function SetupWorkspace({
  title,
  setTitle,
  chapter,
  setChapter,
  style,
  setStyle,
  length,
  setLength,
  includeHook,
  setIncludeHook,
  includeOutro,
  setIncludeOutro,
}: Props) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Type className="w-5 h-5 text-emerald-500" />
        <h2 className="font-display text-2xl uppercase tracking-tight text-black">Pengaturan Naskah</h2>
      </div>

      {/* Identity */}
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="font-mono text-[11px] uppercase text-zinc-500 font-bold tracking-[0.2em] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" /> Judul Manga / Anime
          </label>
          <input
            type="text"
            placeholder="Contoh: One Piece"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="brutal-input w-full"
          />
        </div>
        <div className="space-y-2">
          <label className="font-mono text-[11px] uppercase text-zinc-500 font-bold tracking-[0.2em] flex items-center gap-2">
            <Hash className="w-4 h-4 text-emerald-600" /> Chapter / Episode
          </label>
          <input
            type="text"
            placeholder="Contoh: Chapter 1105"
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            className="brutal-input w-full"
          />
        </div>
      </div>

      {/* Style */}
      <div className="space-y-2">
        <label className="font-mono text-[11px] uppercase text-zinc-500 font-bold tracking-[0.2em] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600" /> Gaya Bahasa
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(['santai', 'formal'] as StyleKey[]).map((s) => (
            <button
              key={s}
              onClick={() => setStyle(s)}
              className={`py-4 border-[3px] border-black font-display text-lg uppercase tracking-tight transition-all
                ${style === s
                  ? 'bg-emerald-400 text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
                  : 'bg-white text-zinc-400 active:bg-zinc-100'}`}
            >
              {s === 'santai' ? 'Santai' : 'Formal'}
            </button>
          ))}
        </div>
      </div>

      {/* Length */}
      <div className="space-y-2">
        <label className="font-mono text-[11px] uppercase text-zinc-500 font-bold tracking-[0.2em] flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600" /> Panjang Naskah
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(LENGTH_TIERS) as LengthKey[]).map((key) => {
            const tier = LENGTH_TIERS[key];
            const active = length === key;
            return (
              <button
                key={key}
                onClick={() => setLength(key)}
                className={`p-4 border-[3px] border-black text-left transition-all
                  ${active
                    ? 'bg-black text-white shadow-[4px_4px_0px_0px_rgba(16,185,129,1)]'
                    : 'bg-white text-black active:bg-zinc-100'}`}
              >
                <div className="font-display text-lg uppercase tracking-tight leading-none">{tier.label}</div>
                <div className={`font-mono text-[10px] mt-1 ${active ? 'text-emerald-400' : 'text-zinc-400'}`}>
                  {tier.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modules */}
      <div className="space-y-2">
        <label className="font-mono text-[11px] uppercase text-zinc-500 font-bold tracking-[0.2em]">
          Elemen Tambahan
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setIncludeHook(!includeHook)}
            className={`py-4 border-[3px] border-black font-mono text-sm font-bold uppercase tracking-wider transition-all
              ${includeHook ? 'bg-emerald-400 text-black' : 'bg-white text-zinc-400 active:bg-zinc-100'}`}
          >
            Hook {includeHook ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => setIncludeOutro(!includeOutro)}
            className={`py-4 border-[3px] border-black font-mono text-sm font-bold uppercase tracking-wider transition-all
              ${includeOutro ? 'bg-emerald-400 text-black' : 'bg-white text-zinc-400 active:bg-zinc-100'}`}
          >
            Outro {includeOutro ? 'ON' : 'OFF'}
          </button>
        </div>
        <p className="font-mono text-[10px] text-zinc-400 leading-relaxed pt-1">
          Hook = pembuka penarik perhatian. Outro = ajakan like &amp; subscribe di akhir.
        </p>
      </div>
    </div>
  );
}
