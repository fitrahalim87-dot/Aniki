import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, X, Loader2, Sparkles, Copy, FileDown, Trash2, FileText, History as HistoryIcon, Hash, BookOpen, Clock, ChevronDown, ChevronUp, KeyRound, Eye, EyeOff, CheckCircle2, ExternalLink } from 'lucide-react';
import { generateRecap } from './lib/gemini';

interface MangaImage {
  file: File;
  preview: string;
}

interface HistoryEntry {
  id: string;
  title: string;
  chapter: string;
  recap: string;
  wordCount: number;
  date: string;
  thumbnail: string; // Storing first image preview
}

export default function App() {
  const [images, setImages] = useState<MangaImage[]>([]);
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [maxWords, setMaxWords] = useState<number>(300);
  const [style, setStyle] = useState<'santai' | 'formal'>('santai');
  const [includeHook, setIncludeHook] = useState(true);
  const [includeOutro, setIncludeOutro] = useState(true);
  const [recap, setRecap] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // API Key integration
  const [apiKey, setApiKey] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiModal, setShowApiModal] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeySaved, setApiKeySaved] = useState(false);

  // Load history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('manga_recap_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
    const savedKey = localStorage.getItem('aniki_api_key');
    if (savedKey) {
      setApiKey(savedKey);
      setApiKeyInput(savedKey);
    }
  }, []);

  const saveApiKey = () => {
    const trimmed = apiKeyInput.trim();
    setApiKey(trimmed);
    localStorage.setItem('aniki_api_key', trimmed);
    setApiKeySaved(true);
    setTimeout(() => {
      setApiKeySaved(false);
      setShowApiModal(false);
    }, 1200);
  };

  const clearApiKey = () => {
    setApiKey('');
    setApiKeyInput('');
    localStorage.removeItem('aniki_api_key');
  };

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('manga_recap_history', JSON.stringify(history));
  }, [history]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    setImages(prev => [...prev, ...newImages]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': [],
      'image/png': [],
      'image/webp': []
    },
    multiple: true
  } as any);

  const removeImage = (index: number) => {
    setImages(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const clearAll = () => {
    images.forEach(img => URL.revokeObjectURL(img.preview));
    setImages([]);
    setRecap(null);
    setTitle('');
    setChapter('');
  };

  const countWords = (text: string) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  const handleGenerate = async () => {
    if (images.length === 0) return;

    if (!apiKey) {
      setShowApiModal(true);
      return;
    }

    setLoading(true);
    setRecap(null);
    
    try {
      const imageData = await Promise.all(images.map(async img => {
        return new Promise<{ data: string; mimeType: string }>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({
              data: reader.result as string,
              mimeType: img.file.type
            });
          };
          reader.readAsDataURL(img.file);
        });
      }));

      const result = await generateRecap(imageData, { 
        title, 
        chapter, 
        maxWords, 
        style,
        includeHook,
        includeOutro,
        apiKey
      });
      const finalRecap = result || "Gagal membuat recap. Coba lagi.";
      setRecap(finalRecap);

      // Save to history
      const wordCount = countWords(finalRecap);
      
      // Get thumbnail from first image
      const firstImageBase64 = imageData[0].data;

      const newEntry: HistoryEntry = {
        id: Date.now().toString(),
        title: title || 'Tanpa Judul',
        chapter: chapter || 'N/A',
        recap: finalRecap,
        wordCount,
        date: new Date().toLocaleString('id-ID'),
        thumbnail: firstImageBase64
      };

      setHistory(prev => [newEntry, ...prev]);
      
    } catch (error) {
      console.error(error);
      if (error instanceof Error && (error.message === "MISSING_API_KEY" || error.message === "INVALID_API_KEY")) {
        setShowApiModal(true);
        setRecap(error.message === "INVALID_API_KEY" 
          ? "API Key kamu tidak valid atau kadaluarsa. Silakan periksa kembali di menu SET API KEY."
          : null);
      } else {
        const msg = error instanceof Error ? error.message : "Terjadi kesalahan tidak diketahui.";
        setRecap(`Waduh, ada masalah teknis nih: ${msg}. Coba upload gambarnya lagi atau cek koneksi kamu.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      // Fallback untuk konteks yang memblokir Clipboard API (mis. iframe preview)
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
      } catch (err) {
        console.error('Copy gagal:', err);
      }
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const handleDownload = () => {
    if (!recap) return;
    const blob = new Blob([recap], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Recap_${title || 'Anime'}_Ch${chapter || 'X'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F4F4F2] p-4 sm:p-6 lg:p-16 max-w-7xl mx-auto space-y-12 sm:space-y-24 pb-32 sm:pb-48">
      {/* Header */}
      <header className="flex flex-col lg:flex-row justify-between items-center lg:items-end text-center lg:text-left gap-6 sm:gap-12">
        <div className="flex flex-col lg:flex-row items-center lg:items-end gap-5 sm:gap-10">
          <div className="px-5 py-3 sm:px-8 sm:py-5 border-[6px] border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] rotate-[-2deg] flex items-center justify-center shrink-0">
            <span className="font-display text-lg sm:text-2xl md:text-4xl font-black text-black select-none whitespace-nowrap tracking-[0.15em]">
              ANIME KINGDOM
            </span>
          </div>
          <div className="space-y-3 sm:space-y-4">
            <h1 className="font-display text-5xl sm:text-7xl md:text-[10rem] uppercase tracking-[-0.05em] leading-[0.8] text-black">
              ANIKI RECAP
            </h1>
            <p className="font-mono text-zinc-600 uppercase text-[10px] sm:text-sm tracking-[0.25em] sm:tracking-[0.4em] font-bold md:pl-2">
              The Professional Narration Engine for Creators
            </p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 w-full lg:w-auto">
          <button 
            onClick={() => setShowApiModal(true)}
            className={`flex items-center justify-center gap-3 font-display text-base sm:text-lg py-4 px-6 sm:py-5 sm:px-10 transition-all duration-300 border-[6px] border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[4px] active:translate-y-[4px]
              ${apiKey 
                ? 'bg-black text-emerald-400 hover:bg-zinc-800' 
                : 'bg-white text-black hover:bg-zinc-50'}`}
          >
            <KeyRound className="w-5 h-5 sm:w-6 sm:h-6" />
            {apiKey ? 'API: CONNECTED' : 'SET API KEY'}
          </button>

          <button 
            onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center justify-center gap-3 font-display text-base sm:text-lg py-4 px-6 sm:py-5 sm:px-10 transition-all duration-300 border-[6px] border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]
              ${showHistory 
                ? 'bg-black text-white translate-x-[4px] translate-y-[4px] shadow-none' 
                : 'bg-emerald-400 text-black hover:bg-emerald-300 active:shadow-none active:translate-x-[4px] active:translate-y-[4px]'}`}
          >
            <HistoryIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            ARCHIVES: {history.length}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-16">
        
        {/* Input Controls */}
        <div className="lg:col-span-12 space-y-12 sm:space-y-20">
          <section className="brutal-card p-5 sm:p-10 md:p-16 space-y-8 sm:space-y-12">
            <div className="flex items-center gap-4 border-b-[6px] border-black pb-5 sm:pb-8">
              <Sparkles className="w-7 h-7 sm:w-10 sm:h-10 text-emerald-500" />
              <h2 className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-black">Control Terminal</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-12">
              <div className="space-y-5">
                <label className="font-mono text-xs uppercase text-zinc-500 font-black tracking-[0.2em] flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-emerald-600" /> 01. Series Identity
                </label>
                <input 
                  type="text"
                  placeholder="Manga / Anime Title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="brutal-input w-full"
                />
              </div>
              <div className="space-y-5">
                <label className="font-mono text-xs uppercase text-zinc-500 font-black tracking-[0.2em] flex items-center gap-3">
                  <Hash className="w-5 h-5 text-emerald-600" /> 02. Volume / Chapter
                </label>
                <input 
                  type="text"
                  placeholder="Current Progress..."
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  className="brutal-input w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-12">
              <div className="space-y-5">
                <label className="font-mono text-xs uppercase text-zinc-500 font-black tracking-[0.2em] flex items-center gap-3">
                  <FileText className="w-5 h-5 text-emerald-600" /> 03. Script Density
                </label>
                <select 
                  value={maxWords}
                  onChange={(e) => setMaxWords(Number(e.target.value))}
                  className="brutal-input w-full cursor-pointer appearance-none"
                >
                  <option value={100}>100 WORDS • BLITZ</option>
                  <option value={300}>300 WORDS • STANDARD</option>
                  <option value={500}>500 WORDS • NARRATIVE</option>
                  <option value={800}>800 WORDS • DEEP DIVE</option>
                  <option value={1500}>1500 WORDS • COMPLETE RECAP</option>
                </select>
              </div>
              <div className="space-y-5 col-span-1 md:col-span-2">
                <label className="font-mono text-xs uppercase text-zinc-500 font-black tracking-[0.2em] flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-emerald-600" /> 04. Tactical Modules
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 h-full">
                  <div className="flex bg-zinc-100 border-[6px] border-black p-2 h-[72px]">
                    <button 
                      onClick={() => setStyle('santai')}
                      className={`flex-1 font-mono text-xs font-black uppercase transition-all
                        ${style === 'santai' ? 'bg-emerald-400 text-black border-[4px] border-black -m-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' : 'text-zinc-400 hover:text-black'}`}
                    >
                      CHILL
                    </button>
                    <button 
                      onClick={() => setStyle('formal')}
                      className={`flex-1 font-mono text-xs font-black uppercase transition-all
                        ${style === 'formal' ? 'bg-emerald-400 text-black border-[4px] border-black -m-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' : 'text-zinc-400 hover:text-black'}`}
                    >
                      PRO
                    </button>
                  </div>
                  <div className="flex bg-zinc-100 border-[6px] border-black p-2 gap-2 h-[72px]">
                    <button 
                      onClick={() => setIncludeHook(!includeHook)}
                      className={`flex-1 font-mono text-[10px] uppercase transition-all border-[4px] border-transparent
                        ${includeHook ? 'bg-black text-white' : 'text-zinc-400 hover:text-black'}`}
                    >
                      HOOK {includeHook ? '✓' : '✗'}
                    </button>
                    <button 
                      onClick={() => setIncludeOutro(!includeOutro)}
                      className={`flex-1 font-mono text-[10px] uppercase transition-all border-[4px] border-transparent
                        ${includeOutro ? 'bg-black text-white' : 'text-zinc-400 hover:text-black'}`}
                    >
                      OUTRO {includeOutro ? '✓' : '✗'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
          
          {/* Assets Section */}
          <section className="space-y-6 sm:space-y-10">
            <div className="flex items-center justify-between border-b-[6px] border-black pb-5 sm:pb-8 gap-4">
              <h2 className="font-display text-2xl sm:text-5xl md:text-7xl uppercase tracking-tighter text-black flex items-center gap-3 sm:gap-6">
                05. DATA VAULT 
                <span className="text-zinc-300 font-mono text-base sm:text-2xl">({images.length}/20)</span>
              </h2>
              {images.length > 0 && (
                <button 
                  onClick={clearAll}
                  className="font-mono text-xs text-red-500 font-black flex items-center gap-3 hover:bg-black hover:text-white p-3 border-4 border-transparent hover:border-black transition-all uppercase tracking-[0.2em]"
                >
                  <Trash2 className="w-6 h-6" /> PURGE ALL
                </button>
              )}
            </div>
            
            <div 
              {...getRootProps()} 
              className={`border-[6px] border-dashed transition-all duration-300 p-10 sm:p-20 lg:p-32 flex flex-col items-center justify-center text-center gap-6 sm:gap-10 cursor-pointer
                ${isDragActive ? 'border-emerald-400 bg-emerald-400/10' : 'border-zinc-300 bg-white hover:border-black hover:bg-zinc-50'}`}
            >
              <input {...getInputProps()} />
              <div className={`p-6 sm:p-8 rounded-full border-[6px] border-black transition-all duration-500 ${isDragActive ? 'bg-emerald-400 text-black scale-125 rotate-12' : 'bg-black text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]'}`}>
                <Upload className="w-8 h-8 sm:w-12 sm:h-12" />
              </div>
              <div className="space-y-3 sm:space-y-4">
                <p className="font-display text-xl sm:text-4xl lg:text-6xl uppercase tracking-tight text-black">
                  {isDragActive ? 'DEPOSIT PANELS' : 'TAP UNTUK UPLOAD GAMBAR'}
                </p>
                <p className="font-mono text-[10px] sm:text-sm text-zinc-400 uppercase tracking-[0.25em] sm:tracking-[0.4em] font-bold">RAW PANELS • CHAPTERS • LEAKS</p>
              </div>
            </div>

            {/* Asset Preview */}
            <AnimatePresence>
              {images.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3 sm:gap-6"
                >
                  {images.map((img, i) => (
                    <motion.div 
                      key={img.preview} 
                      layout
                      className="relative aspect-[3/4] border-[6px] border-black bg-white group overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] transition-all"
                    >
                      <img src={img.preview} alt="preview" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-110" />
                      <button 
                        onClick={() => removeImage(i)}
                        className="absolute top-2 right-2 bg-white border-[4px] border-black text-black p-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-500 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <div className="absolute bottom-2 left-2 bg-black text-white text-[8px] px-2 py-1 font-mono uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                        Panel #{i+1}
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Action Trigger */}
          <div className="flex justify-center py-6 sm:py-12">
            <button 
              disabled={images.length === 0 || loading}
              onClick={handleGenerate}
              className="brutal-button w-full lg:w-3/4 flex items-center justify-center gap-4 sm:gap-6 py-6 sm:py-10 text-base sm:text-2xl"
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin" />
                  ANALYZING CORE DATA...
                </>
              ) : (
                <>
                  GENERATE SCRIPT
                  <Sparkles className="w-6 h-6 sm:w-8 sm:h-8" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Output Console */}
        <div className="lg:col-span-12">
          <AnimatePresence>
            {loading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-8 sm:space-y-10 py-16 sm:py-32 text-center"
              >
                <div className="relative inline-flex">
                  <div className="absolute inset-0 bg-emerald-400 blur-[80px] opacity-20 animate-pulse"></div>
                  <Loader2 className="w-16 h-16 sm:w-24 sm:h-24 animate-spin text-emerald-500 relative z-10" />
                </div>
                <div className="space-y-4 px-4">
                  <p className="font-display text-2xl sm:text-4xl uppercase text-black italic">PROCESSING SYSTEM RECAP...</p>
                  <p className="font-mono text-[10px] sm:text-xs text-zinc-400 uppercase tracking-[0.3em] sm:tracking-[0.5em] animate-pulse">
                    Parsing visual narrative data...
                  </p>
                </div>
              </motion.div>
            )}

            {recap && !loading && (
              <motion.section 
                initial={{ opacity: 0, scale: 0.98, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="space-y-6 sm:space-y-12 py-8 sm:py-16"
                id="result"
              >
                <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-10 border-b-[8px] border-black pb-6 sm:pb-12">
                  <div className="space-y-4 text-center lg:text-left">
                    <h2 className="font-display text-4xl sm:text-7xl md:text-9xl uppercase text-black tracking-tight flex flex-col lg:flex-row lg:items-center gap-3 sm:gap-6">
                      <FileText className="w-12 h-12 sm:w-20 sm:h-20 text-emerald-400 mx-auto lg:mx-0" />
                      MASTER SCRIPT
                    </h2>
                    <div className="flex flex-wrap justify-center lg:justify-start items-center gap-4 sm:gap-8 font-mono text-[10px] sm:text-xs text-zinc-500 uppercase tracking-[0.2em] font-black">
                      <span className="flex items-center gap-3 bg-zinc-100 px-4 py-2 sm:px-6 sm:py-3 border-[4px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                        <Hash className="w-4 h-4 sm:w-5 sm:h-5 text-black" /> {countWords(recap)} TOTAL WORDS
                      </span>
                      <span className="flex items-center gap-3 bg-zinc-100 px-4 py-2 sm:px-6 sm:py-3 border-[4px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                        <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-black" /> TIME: {new Date().toLocaleTimeString('id-ID')}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 w-full lg:w-auto">
                    <button 
                      onClick={() => copyToClipboard(recap)}
                      className={`flex-1 lg:flex-none flex items-center justify-center gap-4 font-display text-base sm:text-lg px-6 py-4 sm:px-12 sm:py-6 border-[6px] border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all duration-300 uppercase
                        ${copied 
                          ? 'bg-emerald-400 text-black shadow-none translate-x-[6px] translate-y-[6px]' 
                          : 'bg-white text-black hover:bg-zinc-50'}`}
                    >
                      {copied ? 'CORE COPIED ✓' : 'COPY SCRIPT'}
                      <Copy className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <button 
                      onClick={handleDownload}
                      className="flex-1 lg:flex-none flex items-center justify-center gap-4 font-display text-base sm:text-lg px-6 py-4 sm:px-12 sm:py-6 border-[6px] border-black bg-black text-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[6px] hover:translate-y-[6px] transition-all uppercase"
                    >
                      DOWNLOAD .TXT
                      <FileDown className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                  </div>
                </div>

                <div className="brutal-card p-5 sm:p-12 md:p-24 min-h-[400px] sm:min-h-[700px] whitespace-pre-wrap leading-relaxed relative group">
                  <div className="mb-8 sm:mb-20 pb-6 sm:pb-12 border-b-[6px] border-dashed border-zinc-200 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-8">
                    <div className="font-display text-2xl sm:text-5xl md:text-7xl uppercase italic text-black overflow-hidden tracking-tighter text-center md:text-left break-words">
                      {title || 'UNTITLED DATA'} 
                      <span className="text-emerald-400 not-italic mx-3 sm:mx-6">//</span> 
                      <span className="opacity-40">{chapter || 'EPISODE 00'}</span>
                    </div>
                    <div className="bg-emerald-400 text-black font-mono text-[10px] sm:text-xs px-4 py-2 sm:px-6 sm:py-3 uppercase font-black border-[4px] border-black italic shrink-0">
                      SECURE_DATA_OUTPUT
                    </div>
                  </div>
                  <div className="text-zinc-800 font-sans text-lg sm:text-2xl md:text-3xl leading-[1.6] selection:bg-black selection:text-emerald-400">
                    {recap}
                  </div>
                  <div className="mt-8 sm:mt-0 sm:absolute sm:bottom-8 sm:right-12 font-mono text-[10px] text-zinc-300 uppercase italic tracking-widest text-center sm:text-right">
                    Generated by AniKi Narrative System v4.0.0
                  </div>
                </div>

                <div className="emerald-accent-panel p-6 sm:p-12 font-mono text-sm text-zinc-800 flex flex-col md:flex-row items-center gap-6 sm:gap-10 lg:p-16">
                  <div className="shrink-0 bg-black text-emerald-400 p-4 sm:p-6 h-fit font-black border-[6px] border-emerald-400 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] uppercase text-base sm:text-xl rotate-[-2deg]">ADVISORY</div>
                  <p className="leading-relaxed text-base sm:text-lg lg:text-xl font-medium">
                    This script is performance-optimized for high-retention video content. We recommend adding tactical pauses during major character reveals and using dynamic transitions for battle sequences.
                  </p>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* History Stream */}
        <section className="lg:col-span-12 space-y-8 sm:space-y-16 pt-16 sm:pt-32 border-t-[8px] border-black">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-10">
            <div className="space-y-3 sm:space-y-4 text-center md:text-left">
              <h2 className="font-display text-4xl sm:text-7xl md:text-9xl uppercase text-black flex items-center justify-center md:justify-start gap-4 sm:gap-8 tracking-tighter">
                <HistoryIcon className="w-12 h-12 sm:w-20 sm:h-20 lg:w-32 lg:h-32 text-emerald-400" />
                HISTORY
              </h2>
              <p className="font-mono text-[10px] sm:text-xs text-zinc-400 uppercase tracking-[0.4em] sm:tracking-[0.6em] font-black">LOCAL_STORAGE_ENCRYPTED_ARCHIVES</p>
            </div>
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className="w-full md:w-auto justify-center font-mono text-xs sm:text-sm uppercase text-black font-black tracking-[0.2em] sm:tracking-[0.4em] flex items-center gap-3 sm:gap-4 hover:bg-emerald-400 p-4 sm:p-6 border-[6px] border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[6px] hover:translate-y-[6px] transition-all bg-white"
            >
              {showHistory ? <><ChevronUp className="w-6 h-6 sm:w-8 sm:h-8" /> COLLAPSE SECTION</> : <><ChevronDown className="w-6 h-6 sm:w-8 sm:h-8" /> REVEAL ARCHIVES ({history.length})</>}
            </button>
          </div>

          <AnimatePresence>
            {showHistory && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                {history.length === 0 ? (
                  <div className="p-40 text-center border-[6px] border-dashed border-zinc-200 font-mono text-zinc-400 uppercase tracking-[0.5em] text-lg bg-white">
                    DATABASE IS VACANT // NO SCRIPTS FOUND.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-12">
                    {history.map((item) => (
                      <motion.div 
                        key={item.id}
                        layout
                        className="brutal-card p-5 sm:p-10 group hover:translate-x-[-8px] hover:translate-y-[-8px] hover:shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] transition-all duration-300"
                      >
                        <div className="flex gap-5 sm:gap-10">
                          <div className="w-24 h-32 sm:w-32 sm:h-44 lg:w-40 lg:h-56 border-[6px] border-black bg-zinc-100 shrink-0 overflow-hidden relative shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                            <img src={item.thumbnail} alt="thumb" className="w-full h-full object-cover transition-all duration-500 group-hover:scale-110 grayscale group-hover:grayscale-0" />
                          </div>
                          <div className="flex-1 space-y-3 sm:space-y-4 overflow-hidden py-2">
                            <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl uppercase truncate text-black group-hover:text-emerald-500 transition-colors leading-none tracking-tight">{item.title}</h3>
                            <p className="font-mono text-xs text-zinc-500 uppercase tracking-[0.2em] border-b-[4px] border-black pb-3 w-fit pr-4 font-black">CHAPTER: {item.chapter}</p>
                            <div className="flex flex-wrap gap-4 pt-6">
                              <span className="text-xs font-mono bg-emerald-400 text-black px-4 py-2 uppercase font-black border-[4px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">{item.wordCount} WORDS</span>
                              <span className="text-[10px] font-mono bg-zinc-100 text-zinc-500 px-4 py-2 border-[4px] border-black uppercase font-black">{item.date}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="pt-6 sm:pt-12 space-y-6">
                          <div className="flex gap-4 sm:gap-6">
                            <button 
                              onClick={() => {
                                setRecap(item.recap);
                                setTitle(item.title);
                                setChapter(item.chapter);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="flex-1 font-display text-lg sm:text-xl border-[6px] border-black bg-white text-black py-4 sm:py-6 hover:bg-emerald-400 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[6px] hover:translate-y-[6px] transition-all uppercase font-black"
                            >
                              OPEN_DATA
                            </button>
                            <button 
                              onClick={() => deleteHistoryItem(item.id)}
                              className="w-16 sm:w-20 flex items-center justify-center border-[6px] border-black bg-white text-zinc-300 hover:text-red-500 hover:bg-zinc-50 transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] group/del"
                            >
                              <Trash2 className="w-6 h-6 sm:w-8 sm:h-8 group-hover/del:scale-110 transition-transform" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* Footer Branding */}
      <footer className="pt-24 sm:pt-48 text-center space-y-6 sm:space-y-10">
         <div className="h-2 w-32 sm:w-48 bg-black mx-auto rounded-full"></div>
         <div className="space-y-3 sm:space-y-4">
           <p className="font-display text-lg sm:text-2xl uppercase tracking-[0.2em] sm:tracking-[0.3em] font-black text-black select-none">Anime Kingdom Systems</p>
           <p className="font-mono text-[10px] sm:text-xs font-black text-zinc-400 uppercase tracking-[0.4em] sm:tracking-[0.8em]">Industrial Grade Narrative Processor // ©2026</p>
         </div>
      </footer>

      {/* Floating Action Component for Mobile */}
      <button 
        onClick={() => setShowHistory(!showHistory)}
        aria-label="Toggle history"
        className="fixed bottom-6 right-6 sm:bottom-12 sm:right-12 lg:hidden bg-emerald-400 text-black p-5 sm:p-8 z-50 rounded-none border-[6px] border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] sm:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] active:scale-90 transition-transform"
      >
        <HistoryIcon className="w-7 h-7 sm:w-10 sm:h-10" />
      </button>

      {/* API Key Integration Modal */}
      <AnimatePresence>
        {showApiModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto"
            onClick={() => setShowApiModal(false)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white border-[6px] border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] sm:shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] p-6 sm:p-10 md:p-14 space-y-8 sm:space-y-10 relative my-auto"
            >
              <button 
                onClick={() => setShowApiModal(false)}
                className="absolute top-6 right-6 bg-white border-[4px] border-black text-black p-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-red-500 hover:text-white transition-all"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex items-center gap-4 sm:gap-5 border-b-[6px] border-black pb-6 sm:pb-8">
                <div className="p-3 sm:p-4 bg-emerald-400 border-[5px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] sm:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] rotate-[-3deg] shrink-0">
                  <KeyRound className="w-7 h-7 sm:w-9 sm:h-9 text-black" />
                </div>
                <div>
                  <h2 className="font-display text-2xl sm:text-4xl md:text-5xl uppercase tracking-tight text-black">API INTEGRATION</h2>
                  <p className="font-mono text-[10px] md:text-xs text-zinc-500 uppercase tracking-[0.3em] font-black">Gemini AI • Connect Your Key</p>
                </div>
              </div>

              <div className="space-y-5">
                <label className="font-mono text-xs uppercase text-zinc-500 font-black tracking-[0.2em] flex items-center gap-3">
                  <KeyRound className="w-5 h-5 text-emerald-600" /> Gemini API Key
                </label>
                <div className="relative">
                  <input 
                    type={showApiKey ? 'text' : 'password'}
                    placeholder="AIza..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    className="brutal-input w-full pr-16"
                  />
                  <button 
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-black transition-colors"
                    aria-label={showApiKey ? 'Sembunyikan API key' : 'Tampilkan API key'}
                  >
                    {showApiKey ? <EyeOff className="w-6 h-6" /> : <Eye className="w-6 h-6" />}
                  </button>
                </div>
                <a 
                  href="https://aistudio.google.com/app/apikey" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-mono text-xs text-emerald-700 hover:text-black font-black uppercase tracking-[0.15em] underline underline-offset-4"
                >
                  <ExternalLink className="w-4 h-4" /> Dapatkan API Key gratis di Google AI Studio
                </a>
                <p className="font-mono text-[11px] text-zinc-500 leading-relaxed">
                  API Key kamu disimpan hanya di browser ini (localStorage) dan tidak dikirim ke server mana pun selain Google Gemini.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-6 pt-2">
                <button 
                  onClick={saveApiKey}
                  disabled={!apiKeyInput.trim()}
                  className="brutal-button flex-1 flex items-center justify-center gap-4 py-6 text-xl disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  {apiKeySaved ? (
                    <><CheckCircle2 className="w-7 h-7" /> TERSIMPAN</>
                  ) : (
                    <><CheckCircle2 className="w-7 h-7" /> SIMPAN & HUBUNGKAN</>
                  )}
                </button>
                {apiKey && (
                  <button 
                    onClick={clearApiKey}
                    className="flex items-center justify-center gap-3 font-display text-lg px-8 py-6 border-[6px] border-black bg-white text-red-500 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:bg-red-500 hover:text-white hover:shadow-none hover:translate-x-[8px] hover:translate-y-[8px] transition-all uppercase"
                  >
                    <Trash2 className="w-6 h-6" /> HAPUS
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
