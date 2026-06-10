import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  X, 
  Loader2, 
  Sparkles, 
  Copy, 
  Trash2, 
  FileText, 
  History as HistoryIcon, 
  Zap, 
  Image as ImageIcon, 
  Maximize, 
  Minimize, 
  Coins,
  Check,
  ArrowLeft,
  Settings2,
  Key,
  Link2
} from 'lucide-react';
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
  wordCount?: number;
  date: string;
  thumbnail: string;
}

export default function App() {
  const [images, setImages] = useState<MangaImage[]>([]);
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [notes, setNotes] = useState('');
  
  // Custom states matching NeoV-7 parameters
  const [activeTab, setActiveTab] = useState<'bahan' | 'editor'>('bahan');
  const [productionMode, setProductionMode] = useState<'kilat' | 'seri'>('kilat');
  const [style, setStyle] = useState<'santai' | 'formal'>('santai');
  const [includeHook, setIncludeHook] = useState(true);
  const [includeOutro, setIncludeOutro] = useState(true);
  const [introStyle, setIntroStyle] = useState<'youtube' | 'topoint'>('youtube');
  const [minWords] = useState<number>(500);
  const [maxWords] = useState<number>(1000);
  const [mana, setMana] = useState<number>(1212);

  const [recap, setRecap] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionUsage, setSessionUsage] = useState<number>(0);

  // Custom states for custom API Keys
  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [openaiApiKey, setOpenaiApiKey] = useState<string>('');
  const [activeProvider, setActiveProvider] = useState<'gemini' | 'openai'>('gemini');
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  useEffect(() => {
    // Usage Tracking Logic
    const today = new Date().toISOString().split('T')[0];
    const savedUsage = localStorage.getItem('manga_recap_usage');
    
    if (savedUsage) {
      try {
        const { date, count } = JSON.parse(savedUsage);
        if (date === today) {
          setSessionUsage(count);
        } else {
          localStorage.setItem('manga_recap_usage', JSON.stringify({ date: today, count: 0 }));
          setSessionUsage(0);
        }
      } catch (e) {
        console.error("Failed to parse usage", e);
      }
    } else {
      localStorage.setItem('manga_recap_usage', JSON.stringify({ date: today, count: 0 }));
    }

    const savedHistory = localStorage.getItem('manga_recap_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }

    const savedMana = localStorage.getItem('manga_recap_mana');
    if (savedMana) {
      setMana(Number(savedMana));
    }

    // Restore API Keys
    const savedGeminiKey = localStorage.getItem('aniki_gemini_api_key');
    if (savedGeminiKey) {
      setGeminiApiKey(savedGeminiKey);
    }
    const savedOpenaiKey = localStorage.getItem('aniki_openai_api_key');
    if (savedOpenaiKey) {
      setOpenaiApiKey(savedOpenaiKey);
    }
    const savedProvider = localStorage.getItem('aniki_active_provider');
    if (savedProvider === 'gemini' || savedProvider === 'openai') {
      setActiveProvider(savedProvider as 'gemini' | 'openai');
    }
  }, []);

  const updateUsage = () => {
    const today = new Date().toISOString().split('T')[0];
    const savedUsage = localStorage.getItem('manga_recap_usage');
    let count = 0;
    if (savedUsage) {
      const parsed = JSON.parse(savedUsage);
      count = parsed.date === today ? parsed.count + 1 : 1;
    } else {
      count = 1;
    }
    localStorage.setItem('manga_recap_usage', JSON.stringify({ date: today, count }));
    setSessionUsage(count);
  };

  useEffect(() => {
    localStorage.setItem('manga_recap_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('manga_recap_mana', mana.toString());
  }, [mana]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (images.length + acceptedFiles.length > 500) {
      alert("Maksimal 500 gambar cuy! Slot penuh.");
      return;
    }
    setIsUploadingImages(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const newImages = acceptedFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    
    // Strict Natural Sorting sorted by Name (e.g., Image 1, Image 2, Image 3)
    const updatedImages = [...images, ...newImages].sort((a, b) => 
      a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' })
    );
    setImages(updatedImages);
    setIsUploadingImages(false);
  }, [images]);

  const preprocessImages = async (imageFiles: MangaImage[]) => {
    return Promise.all(imageFiles.map(async img => {
      return new Promise<{ data: string; mimeType: string }>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const result = reader.result as string;
          
          const compressedData = await new Promise<string>((res) => {
            const image = new Image();
            image.onload = () => {
              const canvas = document.createElement('canvas');
              const MAX_WIDTH = 1200;
              const MAX_HEIGHT = 1200;
              let width = image.width;
              let height = image.height;

              if (width > height) {
                if (width > MAX_WIDTH) {
                  height *= MAX_WIDTH / width;
                  width = MAX_WIDTH;
                }
              } else {
                if (height > MAX_HEIGHT) {
                  width *= MAX_HEIGHT / height;
                  height = MAX_HEIGHT;
                }
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx?.drawImage(image, 0, 0, width, height);
              res(canvas.toDataURL('image/jpeg', 0.8));
            };
            image.src = result;
          });

          resolve({
            data: compressedData || "",
            mimeType: "image/jpeg"
          });
        };
        reader.readAsDataURL(img.file);
      });
    }));
  };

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
    setNotes('');
  };

  const handleGenerate = async () => {
    if (images.length === 0) return;
    
    // Check if the appropriate key is configured
    const activeKey = activeProvider === 'gemini' ? geminiApiKey : openaiApiKey;
    if (!activeKey) {
      setShowSettingsModal(true);
      return;
    }
    
    setLoading(true);
    setRecap(null);
    
    try {
      const imageData = await preprocessImages(images);

      const result = await generateRecap(imageData, { 
        title, 
        chapter, 
        style,
        includeHook,
        includeOutro,
        introStyle,
        minWords,
        maxWords,
        apiKey: geminiApiKey,
        backupKey: openaiApiKey,
        provider: activeProvider,
        notes
      });
      const finalRecap = result || "Gagal membuat recap. Coba lagi.";
      setRecap(finalRecap);
      
      updateUsage();
      setMana(prev => Math.max(0, prev - 3));

      const firstImageBase64 = imageData[0].data;

      const newEntry: HistoryEntry = {
        id: Date.now().toString(),
        title: title || 'Tanpa Judul',
        chapter: chapter || 'N/A',
        recap: finalRecap,
        date: new Date().toLocaleString('id-ID'),
        thumbnail: firstImageBase64
      };

      setHistory(prev => [newEntry, ...prev]);
      
      const resultElement = document.getElementById('result');
      if (resultElement) {
        resultElement.scrollIntoView({ behavior: 'smooth' });
      }
      
    } catch (error: any) {
      console.error(error);
      setRecap(error?.message || "Waduh, ada masalah teknis nih. Coba upload gambarnya lagi atau cek kuota API kamu.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="min-h-screen manga-grid-bg relative selection:bg-emerald-600 selection:text-white font-bold text-emerald-950 pb-20">
      
      {/* Decorative vertical badge side bar matching the AniKi Script brand bar */}
      <div className="hidden lg:block fixed left-0 top-0 bottom-0 w-16 border-r-2 border-emerald-950 bg-cream-200 z-50 shadow-[2px_0_5px_rgba(2,44,34,0.05)]">
        <div className="flex flex-col items-center py-8 gap-12 h-full justify-between">
          <div className="font-display font-black text-emerald-950 text-lg tracking-widest whitespace-nowrap flex select-none" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            ANIKI SCRIPT
          </div>
          <div className="flex-1 flex flex-col gap-8 justify-center">
            <Zap className="w-5 h-5 text-emerald-700 hover:text-emerald-950 transition-colors cursor-pointer" />
            <ImageIcon className="w-5 h-5 text-emerald-700 hover:text-emerald-950 transition-colors cursor-pointer" onClick={() => setActiveTab('bahan')} />
            <FileText className="w-5 h-5 text-emerald-700 hover:text-emerald-950 transition-colors cursor-pointer" onClick={() => setActiveTab('editor')} />
          </div>
          <div className="w-1 h-32 bg-emerald-950 rounded-full"></div>
        </div>
      </div>

      <div className="lg:pl-16">
        
        {/* ANIKI SCRIPT BRANDED TOP BAR */}
        <header className="border-b-2 border-emerald-950 bg-cream-50/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            {/* Logo and Brand */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 border-2 border-emerald-950 bg-emerald-800 text-white font-display font-black skew-x-6 flex items-center justify-center text-xl shadow-[2px_2px_0px_0px_rgba(2,44,34,1)] select-none">
                <span className="-skew-x-6 inline-block">A</span>
              </div>
              <div className="flex flex-col">
                <span className="font-display font-black text-xl italic tracking-tighter text-emerald-950">AniKi Script</span>
                <span className="font-mono text-[8px] font-bold text-emerald-700 tracking-widest leading-none mt-0.5">MANGA RECAP ENGINE</span>
              </div>
            </div>

            {/* User credentials and Mana credits */}
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex flex-col text-right">
                <span className="font-mono text-[8px] font-black text-emerald-800/60 leading-none">ANIME KINGDOM</span>
                <span className="font-sans text-[10px] font-extrabold text-emerald-950 uppercase mt-0.5">fitrahalim87</span>
              </div>

              {/* API Key configuration status button */}
              <button 
                onClick={() => setShowSettingsModal(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 border-2 border-emerald-950 rounded-lg transition-all active:translate-y-0.5 active:shadow-none hover:bg-cream-200 cursor-pointer
                  ${((activeProvider === 'gemini' && !geminiApiKey) || (activeProvider === 'openai' && !openaiApiKey))
                    ? 'bg-rose-100 text-rose-950 border-rose-950 shadow-[2px_2px_0px_0px_rgba(159,18,57,1)]' 
                    : 'bg-emerald-100 text-emerald-950 border-emerald-950 shadow-[2px_2px_0px_0px_rgba(21,128,61,1)]'}`}
              >
                <Settings2 className="w-3.5 h-3.5 text-emerald-800" />
                <span className="font-mono text-[10px] font-black uppercase">
                  {((activeProvider === 'gemini' && !geminiApiKey) || (activeProvider === 'openai' && !openaiApiKey))
                    ? 'SET_KEY_🚨' 
                    : `${activeProvider.toUpperCase()} READY`}
                </span>
              </button>

              {/* Mana Counter Badge directly from NeoV-7 config UI */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 border-2 border-emerald-950 bg-cream-200 text-emerald-900 rounded-lg shadow-[2px_2px_0px_0px_rgba(21,128,61,1)]">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span className="font-mono text-xs font-black">{mana} MANA</span>
              </div>

              {/* Avatar profile matching manga style */}
              <div className="w-9 h-9 border-2 border-emerald-950 bg-emerald-100 rounded-md overflow-hidden shadow-[2px_2px_0px_0px_rgba(2,44,34,1)] flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3" 
                  alt="avatar" 
                  className="w-full h-full object-cover rounded-sm grayscale"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </header>

        {/* NEOV-7 DOUBLE TAB SWITCHER */}
        <div className="border-b-2 border-emerald-950 bg-cream-200/50">
          <div className="max-w-6xl mx-auto grid grid-cols-2">
            <button
              onClick={() => setActiveTab('bahan')}
              className={`py-5 font-display text-base md:text-lg font-black tracking-widest uppercase transition-all flex items-center justify-center gap-2 border-r-2 border-emerald-950
                ${activeTab === 'bahan' 
                  ? 'bg-emerald-800 text-white border-b-4 border-b-emerald-950' 
                  : 'text-emerald-800/60 hover:bg-cream-200/90'}`}
            >
              <ImageIcon className="w-5 h-5" />
              BAHAN TEMPA
            </button>
            <button
              onClick={() => setActiveTab('editor')}
              className={`py-5 font-display text-base md:text-lg font-black tracking-widest uppercase transition-all flex items-center justify-center gap-2
                ${activeTab === 'editor' 
                  ? 'bg-emerald-800 text-white border-b-4 border-b-emerald-950' 
                  : 'text-emerald-800/60 hover:bg-cream-200/90'}`}
            >
              <FileText className="w-5 h-5" />
              EDITOR
            </button>
          </div>
        </div>

        {/* CORE INTERACTION CONTROLS BAR */}
        <div className="border-b-2 border-emerald-950 bg-cream-50 py-4 px-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
            
            {/* Interactive Section Header Indicator */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 border-2 border-emerald-950 rounded-lg flex items-center justify-center bg-cream-200 text-emerald-800">
                <ArrowLeft className="w-4 h-4 cursor-pointer" onClick={() => setActiveTab(activeTab === 'editor' ? 'bahan' : 'bahan')} />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-extrabold text-xs uppercase tracking-wider text-emerald-800 leading-none">
                  {activeTab === 'bahan' ? 'PULKAN KOMIK' : 'MESIN TEMPA NASKAH'}
                </span>
                <span className="font-mono text-[9px] text-emerald-800/60 leading-none mt-1 uppercase">
                  {activeTab === 'bahan' ? 'BAHAN TEMPA / UPLOAD PANEL KOMIK' : 'AI-POWERED SCRIPT GENERATION'}
                </span>
              </div>
            </div>

            {/* Middle Big Center Floating-Style Fullscreen Toggle (No Text, Big Icon, Centered) */}
            <div className="flex justify-center flex-1 sm:flex-initial">
              <button 
                onClick={toggleFullscreen}
                className="w-12 h-12 border-2 border-emerald-950 bg-emerald-800 hover:bg-emerald-700 text-white rounded-full transition-all shadow-[2px_2px_0px_0px_rgba(2,44,34,1)] active:translate-y-0.5 active:shadow-none flex items-center justify-center"
                aria-label={isFullscreen ? "Minimize" : "Maximize"}
                title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
              >
                {isFullscreen ? (
                  <Minimize className="w-5 h-5 animate-pulse" />
                ) : (
                  <Maximize className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Global History and slots usage */}
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowHistory(true)}
                className="px-4 py-2 border-2 border-emerald-950 bg-cream-200 hover:bg-cream-300 text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-2 rounded shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]"
              >
                <HistoryIcon className="w-3.5 h-3.5 text-emerald-800" />
                RIWAYAT
              </button>
              
              <div className="p-2 border-2 border-emerald-950 bg-cream-100 rounded text-right min-w-[124px]">
                <span className="block text-[7px] font-bold text-emerald-800/60 uppercase leading-none">LIMIT HARI INI</span>
                <span className="font-mono text-xs font-black text-emerald-950 leading-none mt-1 inline-block">{sessionUsage} KALI GENERATE</span>
              </div>
            </div>
          </div>
        </div>

        {/* CONTAINER SHELL FROM THE NEOV-7 SYSTEM */}
        <main className="max-w-6xl mx-auto px-6 py-10">
          
          <AnimatePresence mode="wait">
            
            {/* TAB 1: BAHAN TEMPA SCREEN */}
            {activeTab === 'bahan' && (
              <motion.div 
                key="bahan-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-8"
              >
                {/* Upload Action Zone */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="font-display font-extrabold text-lg uppercase tracking-tight text-emerald-950">
                      UPLOAD PANEL KOMIK
                    </h3>
                    <span className="font-mono text-xs text-emerald-800/60 font-black">
                      {images.length}/500 PANEL DIUNGGAH
                    </span>
                  </div>

                  <div 
                    {...getRootProps()} 
                    className={`manga-card min-h-[320px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-12 transition-all cursor-pointer
                      ${isDragActive ? 'bg-emerald-700/10 border-emerald-700' : 'bg-[#e9ddcb]/35 border-emerald-950 hover:bg-cream-200/90 hover:border-emerald-800'}`}
                  >
                    <input {...getInputProps()} />
                    <AnimatePresence mode="wait">
                      {isUploadingImages ? (
                        <motion.div 
                          key="loading-images"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          className="flex flex-col items-center gap-4 text-center"
                        >
                          <Loader2 className="w-14 h-14 text-emerald-700 animate-spin" />
                          <h4 className="font-display font-black italic uppercase text-xl">MEMPROSES & MENYUSUN BERKAS...</h4>
                        </motion.div>
                      ) : (
                        <motion.div 
                          key="upload-prompt"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex flex-col items-center gap-6 text-center"
                        >
                          <div className="w-20 h-20 border-2 border-emerald-950 flex items-center justify-center bg-cream-100 rounded-xl shadow-[3px_3px_0px_0px_rgba(2,44,34,1)]">
                            <Upload className="w-9 h-9 text-emerald-800/60" />
                          </div>
                          <div className="space-y-2">
                            <p className="font-display font-black text-2xl tracking-tight uppercase italic leading-none">
                              {isDragActive ? 'LEPAS DISINI CUY!' : 'LETAKKAN GAMBAR DI SINI'}
                            </p>
                            <p className="font-sans text-xs text-emerald-800/70 max-w-md mx-auto font-medium">
                              Seret atau klik untuk memilih gambar panel komik. Panel otomatis disusun secara urut abjad & angka dari nama berkas (Image 1, Image 2, dst).
                            </p>
                            <p className="font-mono text-[9px] text-emerald-700/60 uppercase tracking-widest font-black pt-2">
                              MENDUKUNG JPEG, PNG, WEBP • HINGGA 500 GAMBAR
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Previews Grid Area */}
                <AnimatePresence>
                  {images.length > 0 && (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center px-2">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 bg-emerald-700 rounded-full animate-ping"></span>
                          <span className="text-xs font-black text-emerald-950 uppercase tracking-widest">
                            URUTAN PANEL TERSELEKSI ({images.length} TOTAL)
                          </span>
                        </div>
                        <button 
                          onClick={clearAll} 
                          className="text-xs font-black text-red-700 hover:text-red-900 hover:underline uppercase tracking-widest transition-all"
                        >
                          Kosongkan Seluruh Slot
                        </button>
                      </div>

                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-5"
                      >
                        {images.map((img, i) => (
                          <motion.div 
                            key={img.preview} 
                            layout
                            className="group relative aspect-[3/4] bg-[#f4ecdf] border-2 border-emerald-950 shadow-[4px_4px_0px_0px_rgba(2,44,34,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all overflow-hidden rounded"
                          >
                            <img src={img.preview} alt={`panel-${i}`} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                            
                            {/* Visual index: strict name mapping "Image X" indicating sorting correctness */}
                            <div className="absolute inset-x-0 bottom-0 bg-emerald-950/90 p-1.5 font-mono text-[9px] text-center text-white opacity-95 flex flex-col items-center justify-center">
                              <span className="font-extrabold text-[10px] text-emerald-300 leading-none">Image {i + 1}</span>
                              <span className="truncate max-w-full text-[8px] opacity-75 mt-0.5 whitespace-nowrap">{img.file.name}</span>
                            </div>

                            {/* Hover info badge */}
                            <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-emerald-950 text-white rounded font-mono text-[8px] opacity-0 group-hover:opacity-100 transition-opacity">
                              #{i+1}
                            </div>
                            
                            {/* Hover delete/close trigger */}
                            <button 
                              onClick={() => removeImage(i)}
                              className="absolute top-1 right-1 w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-red-800 hover:scale-110 shadow-sm"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </motion.div>

                      {/* Ready to generate action helper block */}
                      <div className="flex justify-center pt-8">
                        <button 
                          onClick={() => setActiveTab('editor')}
                          className="px-8 py-4 bg-emerald-700 text-white border-2 border-emerald-950 rounded font-display font-black uppercase tracking-wider shadow-[4px_4px_0px_0px_rgba(2,44,34,1)] hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_rgba(2,44,34,1)] transition-all flex items-center gap-2 text-sm"
                        >
                          <span>LANJUT KE PARAMETER EDITOR</span>
                          <Zap className="w-4 h-4 fill-white animate-pulse" />
                        </button>
                      </div>
                    </div>
                  )}
                </AnimatePresence>

              </motion.div>
            )}

            {/* TAB 2: EDITOR CONFIGURATION & OUTPUT SCREEN */}
            {activeTab === 'editor' && (
              <motion.div 
                key="editor-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10"
              >
                {/* Inputs Setup Bar */}
                <section className="lg:col-span-5 space-y-8">
                  <div className="space-y-2">
                    <h2 className="font-display text-2xl font-black italic uppercase tracking-tight text-emerald-950">KONFIGURASI AI</h2>
                    <p className="font-sans text-xs text-emerald-800/70">Sesuaikan parameter naskah di bawah untuk memaksimalkan hasil tempa AI.</p>
                  </div>

                  {/* Mode Produksi Switcher matching the image exactly */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-none">PILIH MODE PRODUKSI</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => setProductionMode('kilat')}
                        className={`py-3.5 font-display text-xs font-black uppercase italic rounded border-2 border-emerald-950 transition-all flex items-center justify-center gap-2
                          ${productionMode === 'kilat' 
                            ? 'bg-emerald-800 text-white shadow-[3px_3px_0px_0px_rgba(2,44,34,1)]' 
                            : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300/40'}`}
                      >
                        🚀 KILAT (1 CH)
                      </button>
                      <button 
                        onClick={() => setProductionMode('seri')}
                        className={`py-3.5 font-display text-xs font-black uppercase italic rounded border-2 border-emerald-950 transition-all flex items-center justify-center gap-2
                          ${productionMode === 'seri' 
                            ? 'bg-emerald-800 text-white shadow-[3px_3px_0px_0px_rgba(2,44,34,1)]' 
                            : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300/40'}`}
                      >
                        📚 SERI (VIDEO PART)
                      </button>
                    </div>
                  </div>

                  {/* Title and Chapter Form Inputs */}
                  <div className="space-y-5 p-6 border-2 border-emerald-950 bg-cream-200/40 rounded-lg shadow-[3px_3px_0px_0px_rgba(2,44,34,1)]">
                    <div className="group">
                      <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-2">JUDUL SERI / MANGA</label>
                      <input 
                        type="text"
                        placeholder="E.g. SOLO LEVELING"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="brutal-input w-full p-3 text-xs uppercase"
                      />
                    </div>
                    <div className="group">
                      <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-2">NOMOR CHAPTER</label>
                      <input 
                        type="text"
                        placeholder="E.g. 179"
                        value={chapter}
                        onChange={(e) => setChapter(e.target.value)}
                        className="brutal-input w-full p-3 text-xs uppercase"
                      />
                    </div>
                    <div className="group">
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-none">CATATAN KARAKTER & ALUR (OPSIONAL)</label>
                        <span className="text-[9px] font-mono font-bold bg-emerald-900/10 text-emerald-800 px-1 py-0.5 rounded leading-none uppercase">SOLUSI SALAH CHARA</span>
                      </div>
                      <textarea 
                        rows={3}
                        placeholder="Petunjuk khusus biar AI gak ngaco. Contoh: Arisa = Kakak rambut hitam-putih; Aina = Adik; Hayato = Cowok. Aina memegang dadanya sendiri (bukan kancing Hayato)."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="brutal-input w-full p-3 text-xs bg-cream-50 font-normal focus:outline-none focus:ring-1 focus:ring-emerald-900 resize-none placeholder:text-emerald-950/30"
                      />
                      <p className="font-mono text-[9px] text-emerald-800/70 mt-1 leading-normal">
                        💡 Tulis nama/ciri karakter atau koreksi adegan spesifik agar AI tidak kebalik menukar aksi antar karakter.
                      </p>
                    </div>
                  </div>

                  {/* Intro/Outro structural layout rules matching NeoV-7 format */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-none">STRUKTUR NASKAH</label>
                    
                    {/* GUNAKAN INTRO ROW ACTION BUTTON */}
                    <div 
                      onClick={() => setIncludeHook(!includeHook)}
                      className={`p-4 border-2 border-emerald-950 rounded-md transition-all flex items-center justify-between cursor-pointer leading-none
                        ${includeHook ? 'bg-cream-300/60 border-emerald-950' : 'bg-transparent text-emerald-800/40 border-emerald-950/30'}`}
                    >
                      <span className="font-display font-black text-xs uppercase tracking-wide">GUNAKAN INTRO HOOK</span>
                      <div className={`w-6 h-6 border-2 rounded flex items-center justify-center transition-all ${includeHook ? 'bg-emerald-700 border-emerald-950 text-white' : 'border-emerald-950/30'}`}>
                        {includeHook && <Check className="w-4 h-4" />}
                      </div>
                    </div>

                    {/* GUNAKAN OUTRO ROW ACTION BUTTON */}
                    <div 
                      onClick={() => setIncludeOutro(!includeOutro)}
                      className={`p-4 border-2 border-emerald-950 rounded-md transition-all flex items-center justify-between cursor-pointer leading-none
                        ${includeOutro ? 'bg-cream-300/60 border-emerald-950' : 'bg-transparent text-emerald-800/40 border-emerald-950/30'}`}
                    >
                      <span className="font-display font-black text-xs uppercase tracking-wide">GUNAKAN OUTRO CHANNEL</span>
                      <div className={`w-6 h-6 border-2 rounded flex items-center justify-center transition-all ${includeOutro ? 'bg-emerald-700 border-emerald-950 text-white' : 'border-emerald-950/30'}`}>
                        {includeOutro && <Check className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Narrative Tone Style Options */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-none">GAYA NASKAH</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => setStyle('formal')}
                        className={`py-3 font-display font-bold text-xs uppercase italic transition-all border-2 border-emerald-950 rounded
                          ${style === 'formal' ? 'bg-emerald-700 text-white shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]' : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300/40'}`}
                      >
                        FORMAL (BAKU)
                      </button>
                      <button 
                        onClick={() => setStyle('santai')}
                        className={`py-3 font-display font-bold text-xs uppercase italic transition-all border-2 border-emerald-950 rounded
                          ${style === 'santai' ? 'bg-emerald-700 text-white shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]' : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300/40'}`}
                      >
                        NATURAL (ANIKI)
                      </button>
                    </div>
                  </div>

                  {/* Intro Type Toggle Option */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-none">GAYA INTRO HOOK</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => setIntroStyle('youtube')}
                        className={`py-3 font-display font-bold text-xs uppercase italic transition-all border-2 border-emerald-950 rounded
                          ${introStyle === 'youtube' ? 'bg-emerald-700 text-white shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]' : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300/40'}`}
                      >
                        YOUTUBE HOOK
                      </button>
                      <button 
                        onClick={() => setIntroStyle('topoint')}
                        className={`py-3 font-display font-bold text-xs uppercase italic transition-all border-2 border-emerald-950 rounded
                          ${introStyle === 'topoint' ? 'bg-emerald-700 text-white shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]' : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300/40'}`}
                      >
                        TO POINT
                      </button>
                    </div>
                  </div>

                  {/* Big Core Generate Button (Biaya: 3 Mana) */}
                  <div className="pt-4">
                    <button 
                      disabled={images.length === 0 || loading}
                      onClick={handleGenerate}
                      className="w-full relative py-4 bg-emerald-700 hover:bg-emerald-800 text-white font-display font-extrabold uppercase tracking-tight text-xl rounded-lg border-2 border-emerald-950 transition-all flex items-center justify-center gap-2 shadow-[5px_5px_0px_0px_rgba(2,44,34,1)] active:translate-y-1 active:shadow-none disabled:opacity-40 disabled:pointer-events-none"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin" />
                          <span>MENEMPA NASKAH...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-6 h-6" />
                          <div className="text-center flex flex-col leading-none">
                            <span className="font-extrabold italic uppercase tracking-wider text-base leading-none">TEMPA NASKAH SEKARANG</span>
                            <span className="font-mono text-[9px] text-emerald-200 mt-1 uppercase font-black">BIAYA: 3 MANA CREDITS</span>
                          </div>
                        </>
                      )}
                    </button>
                    {images.length === 0 && (
                      <p className="text-center text-[10px] text-red-700 font-extrabold mt-2 uppercase transition-all">
                        ⚠️ UNGGAH PANEL DI TAB "BAHAN TEMPA" TERLEBIH DAHULU YAH CUY!
                      </p>
                    )}
                    {images.length > 0 && ((activeProvider === 'gemini' && !geminiApiKey) || (activeProvider === 'openai' && !openaiApiKey)) && (
                      <p 
                        onClick={() => setShowSettingsModal(true)}
                        className="text-center text-[10px] text-red-600 font-black mt-2 uppercase transition-all flex items-center justify-center gap-1 cursor-pointer hover:underline animate-pulse"
                      >
                        ⚠️ KUNCI API BELUM DISETEL! KLIK DI SINI UNTUK SET UP API KEY BIAR BISA MAJU!
                      </p>
                    )}
                  </div>
                </section>

                {/* Script Display Output reader */}
                <section className="lg:col-span-7 space-y-6">
                  <AnimatePresence mode="wait">
                    {loading ? (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="h-full min-h-[460px] border-2 border-dashed border-emerald-950 bg-cream-100 rounded-xl flex flex-col items-center justify-center p-8 gap-4 text-center"
                      >
                        <Loader2 className="w-14 h-14 text-emerald-750 animate-spin" />
                        <h4 className="font-display font-extrabold text-xl text-emerald-950 uppercase italic tracking-tighter">MENYINTESIS BAHAN & MEMPROSES CITRA</h4>
                        <p className="font-sans text-xs text-emerald-800/70 max-w-sm font-medium">Layanan AI sedang menganalisa panel manga dari kanan ke kiri untuk merangkai naskah video berciri khas premium...</p>
                      </motion.div>
                    ) : recap ? (
                      <motion.div 
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        id="result"
                        className="space-y-6"
                      >
                        {/* Summary Header panel */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-emerald-950 pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-display text-2xl font-black italic uppercase tracking-tight text-emerald-900">Naskah Terbuat</h3>
                              <span className="px-2 py-0.5 bg-emerald-950 text-white rounded text-[8px] font-black uppercase tracking-widest mt-1">VOICE-OVER READY</span>
                            </div>
                            <span className="font-mono text-[9px] text-emerald-800/60 font-medium">Bahan didukung oleh model AI tercanggih</span>
                          </div>
                          
                          <button 
                            onClick={() => copyToClipboard(recap)}
                            className={`px-5 py-2.5 font-display font-black text-xs uppercase italic tracking-wider transition-all border-2 border-emerald-950 rounded shadow-[3px_3px_0px_0px_rgba(2,44,34,1)] active:translate-y-0.5 active:shadow-none
                              ${copied ? 'bg-emerald-950 text-white' : 'bg-emerald-700 text-white hover:bg-emerald-800'}`}
                          >
                            {copied ? 'BERHASIL DISALIN!' : 'SALIN NASKAH'}
                          </button>
                        </div>

                        {/* Script Content Reader Card */}
                        <div className="manga-card p-6 md:p-10 border-2 border-emerald-950 bg-cream-50 rounded-xl shadow-[4px_4px_0px_0px_rgba(2,44,34,1)] relative">
                          <div className="absolute top-0 right-0 p-4 opacity-[0.03] pointer-events-none">
                            <Zap className="w-64 h-64 text-emerald-950" />
                          </div>
                          <div className="relative font-sans text-base md:text-lg leading-relaxed text-emerald-950 font-bold whitespace-pre-wrap selection:bg-emerald-700 selection:text-white">
                            {recap}
                          </div>
                        </div>

                        {/* Interactive center bottom copy helper */}
                        <div className="flex justify-center">
                          <button 
                            onClick={() => copyToClipboard(recap)}
                            className="px-6 py-3 border-2 border-emerald-950 bg-cream-200 hover:bg-cream-300 font-display font-extrabold text-xs uppercase tracking-wide gap-2 flex items-center rounded-lg shadow-sm"
                          >
                            <Copy className="w-4 h-4 text-emerald-800" />
                            Salin Hasil Naskah
                          </button>
                        </div>

                      </motion.div>
                    ) : (
                      <div className="h-full min-h-[460px] border-2 border-dashed border-emerald-950 bg-cream-200/20 rounded-xl flex flex-col items-center justify-center p-8 gap-4 text-center">
                        <div className="w-16 h-16 rounded-full border-2 border-emerald-950 bg-cream-200 flex items-center justify-center text-emerald-800/40">
                          <FileText className="w-8 h-8" />
                        </div>
                        <h4 className="font-display font-black text-lg text-emerald-950 uppercase tracking-tight">KONTROL GENERATOR MATANG</h4>
                        <p className="font-sans text-xs text-emerald-800/70 max-w-sm">Setelah panel diunggah, silakan tekan tombol "TEMPA NASKAH SEKARANG" di bagian kiri untuk menuangkan AI story recap secara ajaib.</p>
                      </div>
                    )}
                  </AnimatePresence>
                </section>
              </motion.div>
            )}

          </AnimatePresence>

        </main>

        {/* FOOTER */}
        <footer className="mt-28 border-t-2 border-emerald-950 py-16 px-6 bg-cream-200/50">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="space-y-3 text-center md:text-left">
              <div className="font-display font-extrabold italic text-2xl text-emerald-950">ANIKI SCRIPT</div>
              <p className="font-mono text-[9px] text-emerald-800/60 max-w-sm uppercase tracking-widest leading-loose font-black">
                Didesain khusus untuk alur kerja konten kreator recap manga di Indonesia. Gunakan energi AI dengan bijak!
              </p>
            </div>
            <div className="flex gap-4">
              {['DASHBOARD', 'STORY', 'EXPORT'].map(link => (
                <span key={link} className="font-mono text-[9px] font-black p-2 border-2 border-emerald-950 text-emerald-800 bg-cream-200 rounded">{link}</span>
              ))}
            </div>
          </div>
        </footer>

      </div>

      {/* History Drawer Overlay (simplified) */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-[#022c22]/90 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="fixed inset-y-0 right-0 w-full max-w-xl bg-cream-100 border-l-2 border-emerald-950 z-[101] shadow-2xl flex flex-col p-8"
            >
              <div className="flex items-center justify-between mb-12">
                <h2 className="font-display text-4xl font-black italic uppercase tracking-tight text-emerald-950">Riwayat Tempa</h2>
                <button onClick={() => setShowHistory(false)} className="w-12 h-12 flex items-center justify-center border-2 border-emerald-950 hover:border-emerald-700 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-6 pr-4">
                {history.length === 0 ? (
                  <div className="h-full flex items-center justify-center italic text-emerald-800/60">Belum ada riwayat tercatat.</div>
                ) : (
                  history.map(item => (
                    <div key={item.id} className="group relative border-2 border-emerald-950 bg-cream-200 p-6 flex gap-6 hover:bg-cream-300 transition-all overflow-hidden shadow-[3px_3px_0px_0px_rgba(21,128,61,1)]">
                      <div className="w-20 h-28 shrink-0 bg-cream-300/50 border border-emerald-950/35 grayscale group-hover:grayscale-0 transition-all overflow-hidden rounded">
                        <img src={item.thumbnail} alt="thumb" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="space-y-1">
                          <h3 className="font-display font-black italic uppercase text-lg truncate group-hover:text-emerald-850 transition-colors text-emerald-950">{item.title}</h3>
                          <p className="font-mono text-[10px] text-emerald-800/60 uppercase font-bold">Chapter {item.chapter}</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              setRecap(item.recap);
                              setTitle(item.title);
                              setChapter(item.chapter);
                              setActiveTab('editor'); // automatically switch to editor output tab!
                              setShowHistory(false);
                            }}
                            className="bg-emerald-700 hover:bg-emerald-800 text-white font-display font-extrabold italic text-[10px] px-4 py-2 uppercase transition-all rounded"
                          >
                            Buka Naskah
                          </button>
                          <button onClick={() => deleteHistoryItem(item.id)} className="text-emerald-800/60 hover:text-red-500 transition-colors p-2 flex items-center justify-center">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="absolute -right-4 -bottom-4 font-display font-black text-6xl italic opacity-5 select-none pointer-events-none group-hover:opacity-10 text-emerald-800">#{history.length - history.indexOf(item)}</div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* API Key Configuration Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettingsModal(false)}
              className="fixed inset-0 bg-[#022c22]/95 backdrop-blur-md z-[120]"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="fixed inset-0 m-auto w-full max-w-lg h-fit max-h-[90vh] overflow-y-auto bg-cream-100 border-2 border-emerald-950 z-[121] shadow-2xl rounded-xl flex flex-col p-6 font-bold text-emerald-950"
            >
              <div className="flex items-center justify-between mb-6 border-b-2 border-emerald-950 pb-4">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-emerald-800" />
                  <h2 className="font-display text-2xl font-black italic uppercase tracking-tight text-emerald-950">Konfigurasi API Key</h2>
                </div>
                <button onClick={() => setShowSettingsModal(false)} className="w-10 h-10 flex items-center justify-center border-2 border-emerald-950 hover:border-emerald-700 transition-colors bg-cream-200 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Strict Notice that app needs user key */}
              <div className="bg-red-50 border-2 border-red-950 text-red-950 p-4 rounded-lg mb-6 flex gap-3 text-xs leading-relaxed">
                <div className="text-lg shrink-0">🚨</div>
                <div>
                  <p className="font-black uppercase tracking-tight text-red-900 mb-1">PENTING: API LOCAL DINONAKTIFKAN!</p>
                  <p className="font-sans font-medium text-red-950/80">
                    Aplikasi ini membutuhkan Kunci API pribadi milik Anda agar dapat berfungsi. Data kunci API Anda disimpan aman secara lokal di dalam browser Anda sendiri (<span className="font-mono text-[9px] bg-red-100 px-1 py-0.5 rounded font-black">localStorage</span>) dan langsung digunakan untuk mengirim request ke server AI.
                  </p>
                </div>
              </div>

              {/* Provider selection tabs */}
              <div className="mb-6">
                <span className="block text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-none mb-2">PILIH ENGINE UTAMA</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setActiveProvider('gemini');
                      localStorage.setItem('aniki_active_provider', 'gemini');
                    }}
                    className={`py-2 px-3 text-xs font-display font-bold uppercase border-2 border-emerald-950 rounded transition-all flex items-center justify-center gap-2 cursor-pointer
                      ${activeProvider === 'gemini'
                        ? 'bg-emerald-800 text-white shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]'
                        : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300'}`}
                  >
                    <Sparkles className="w-4 h-4 animate-pulse" />
                    Google Gemini
                  </button>
                  <button
                    onClick={() => {
                      setActiveProvider('openai');
                      localStorage.setItem('aniki_active_provider', 'openai');
                    }}
                    className={`py-2 px-3 text-xs font-display font-bold uppercase border-2 border-emerald-950 rounded transition-all flex items-center justify-center gap-2 cursor-pointer
                      ${activeProvider === 'openai'
                        ? 'bg-emerald-800 text-white shadow-[2px_2px_0px_0px_rgba(2,44,34,1)]'
                        : 'bg-cream-200 text-emerald-800/60 hover:bg-cream-300'}`}
                  >
                    <Key className="w-4 h-4" />
                    OpenAI (Cadangan)
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {/* Google Gemini Card */}
                <div className={`p-4 border-2 rounded-lg bg-cream-50 transition-all ${activeProvider === 'gemini' ? 'border-emerald-950 ring-2 ring-emerald-800/10' : 'border-emerald-950/20 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-700 animate-pulse"></span>
                      <h3 className="font-display font-black uppercase text-sm tracking-tight text-emerald-950">1. Google AI Studio Key (Utama)</h3>
                    </div>
                    <span className="text-[9px] font-mono font-bold bg-cream-200 text-emerald-800 px-1.5 py-0.5 border border-emerald-950/20 rounded">FREE LEVEL</span>
                  </div>

                  <p className="font-sans text-[11px] leading-relaxed text-emerald-800/80 mb-3">
                    Bikin API Key Google AI Studio 100% GRATIS dan gampang sekali tanpa kartu kredit. Klik tombol buat di bawah untuk mendapatkan key secara langsung.
                  </p>

                  <div className="flex gap-2 mb-3">
                    <a 
                      href="https://aistudio.google.com/app/apikey" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-emerald-950 bg-emerald-700 hover:bg-emerald-850 text-white font-display text-[10px] font-black uppercase tracking-wider rounded transition-all shadow-[1.5px_1.5px_0px_0px_rgba(2,44,34,1)] active:translate-y-0.5 active:shadow-none cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      BUAT KEY DI GOOGLE AI STUDIO
                    </a>
                  </div>

                  <input 
                    type="password" 
                    placeholder="Masukkan AI Studio API Key (AIzaSy...)" 
                    value={geminiApiKey}
                    onChange={(e) => {
                      setGeminiApiKey(e.target.value);
                      localStorage.setItem('aniki_gemini_api_key', e.target.value);
                    }}
                    className="w-full py-2 px-3 text-xs bg-cream-50 border-2 border-emerald-950 rounded placeholder:text-emerald-950/30 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  />
                  {geminiApiKey && (
                    <p className="font-mono text-[8px] text-emerald-700 mt-1 uppercase font-black">
                      ✅ Kunci terdeteksi ({geminiApiKey.substring(0, 6)}...{geminiApiKey.slice(-4)})
                    </p>
                  )}
                </div>

                {/* OpenAI Card */}
                <div className={`p-4 border-2 rounded-lg bg-cream-50 transition-all ${activeProvider === 'openai' ? 'border-emerald-950 ring-2 ring-emerald-800/10' : 'border-emerald-950/20 opacity-60'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                      <h3 className="font-display font-black uppercase text-sm tracking-tight text-emerald-950">2. OpenAI API Key (Cadangan)</h3>
                    </div>
                    <span className="text-[9px] font-mono font-bold bg-cream-200 text-emerald-800 px-1.5 py-0.5 border border-emerald-950/20 rounded">CADANGAN</span>
                  </div>

                  <p className="font-sans text-[11px] leading-relaxed text-emerald-800/80 mb-3">
                    Gunakan kunci OpenAI milikmu jika ingin memakai ChatGPT (misalnya gpt-4o-mini) as mesin cadangan saat limit kuota gratisan Google sedang penuh.
                  </p>

                  <div className="flex gap-2 mb-3">
                    <a 
                      href="https://platform.openai.com/api-keys" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-emerald-950 bg-emerald-700 hover:bg-emerald-850 text-white font-display text-[10px] font-black uppercase tracking-wider rounded transition-all shadow-[1.5px_1.5px_0px_0px_rgba(2,44,34,1)] active:translate-y-0.5 active:shadow-none cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      BUAT KEY DI OPENAI PORTAL
                    </a>
                  </div>

                  <input 
                    type="password" 
                    placeholder="Masukkan OpenAI API Key (sk-proj-...)" 
                    value={openaiApiKey}
                    onChange={(e) => {
                      setOpenaiApiKey(e.target.value);
                      localStorage.setItem('aniki_openai_api_key', e.target.value);
                    }}
                    className="w-full py-2 px-3 text-xs bg-cream-50 border-2 border-emerald-950 rounded placeholder:text-emerald-950/30 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  />
                  {openaiApiKey && (
                    <p className="font-mono text-[8px] text-emerald-700 mt-1 uppercase font-black">
                      ✅ Kunci terdeteksi ({openaiApiKey.substring(0, 7)}...{openaiApiKey.slice(-4)})
                    </p>
                  )}
                </div>
              </div>

              <button 
                onClick={() => {
                  const activeKey = activeProvider === 'gemini' ? geminiApiKey : openaiApiKey;
                  if (!activeKey) {
                    alert("Aduhh cuy! Anda memilih Engine " + (activeProvider === 'gemini' ? 'Gemini' : 'OpenAI') + " tapi Kunci API-nya belum diisi/masuk. Silakan ketik kuncinya terlebih dahulu!");
                    return;
                  }
                  setShowSettingsModal(false);
                }}
                className="mt-6 w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-display font-black text-sm uppercase tracking-wider rounded border-2 border-emerald-950 shadow-[3px_3px_0px_0px_rgba(2,44,34,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                SIMPAN & MULAI MENEMPA NASKAH!
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
