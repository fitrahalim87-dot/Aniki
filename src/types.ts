export interface MangaImage {
  file: File;
  preview: string;
}

export interface HistoryEntry {
  id: string;
  title: string;
  chapter: string;
  recap: string;
  date: string;
  thumbnail: string;
}

export type TabId = 'upload' | 'setup' | 'studio' | 'archive';
export type StyleKey = 'santai' | 'formal';
export type LengthKey = 'pendek' | 'sedang' | 'panjang' | 'lengkap';

export const LENGTH_TIERS: Record<LengthKey, { label: string; desc: string; words: number }> = {
  pendek: { label: 'Singkat', desc: 'Padat & cepat', words: 150 },
  sedang: { label: 'Sedang', desc: 'Seimbang', words: 350 },
  panjang: { label: 'Panjang', desc: 'Lebih detail', words: 650 },
  lengkap: { label: 'Lengkap', desc: 'Mendalam', words: 1200 },
};
