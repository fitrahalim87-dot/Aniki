import { GoogleGenAI } from "@google/genai";

export async function generateRecap(
  images: { data: string; mimeType: string }[], 
  context?: { 
    title?: string; 
    chapter?: string; 
    maxWords?: number; 
    style?: 'santai' | 'formal';
    includeHook?: boolean;
    includeOutro?: boolean;
    apiKey?: string;
  }
) {
  // Prioritaskan API key yang dimasukkan pengguna, fallback ke env build-time.
  const apiKey = context?.apiKey?.trim() || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = "gemini-2.5-flash";
  
  const imageParts = images.map(img => ({
    inlineData: {
      data: img.data.split(',')[1], // Remove the data:image/png;base64, part
      mimeType: img.mimeType
    }
  }));

  const contextInfo = (context?.title || context?.chapter) 
    ? `Manga ini berjudul "${context.title || 'Unknown'}" dan ini adalah Chapter ${context.chapter || 'N/A'}. ` 
    : '';

  const styleInstruction = context?.style === 'formal' 
    ? 'Gunakan gaya bahasa formal, baku, dan profesional seperti narasi dokumentari serius.'
    : `Gunakan gaya bahasa SANTAI, GAUL, dan SERU seperti YouTuber recap Indonesia. 
       Ciri khas: gunakan kata ganti seperti "cuy", "receh", "nyinyir", "gak apa-apa".
       Contoh gaya bahasa yang diinginkan:
       "Oke lanjut kita masuk ke part yang kedelapan cuy. Nah disini terlihat kalau di sepanjang jalan Ai seperti biasa langsung cerewet bahas hal random soal makanan gitu. Dan ya kali dengan semangat dia ngebahas tentang tiram goreng kesukaannya. Dia sampai ngebahas detail saus, dari yang rasa khas Inggris sampai ponzu yang segar, seolah-olah seperti lagi mereview makanan di acara TV gitu. Dan anehnya, justru dari ocehan receh itu, Eji ngerasa lebih tenang."`;

  const lengthInstruction = context?.maxWords 
    ? `PENTING: Panjang naskah TIDAK BOLEH LEBIH DARI ${context.maxWords} KATA.`
    : '';

  const hookInstruction = context?.includeHook 
    ? '- HOOK: Buat pembukaan yang sangat menarik (pancingan) di awal naskah untuk menarik perhatian penonton dalam 10 detik pertama.' 
    : 'JANGAN buat bagian Hook pembuka.';

  const outroInstruction = context?.includeOutro
    ? '- OUTRO: Buat kalimat penutup yang mengajak penonton berinteraksi (like/sub) dan berikan sedikit kesimpulan.'
    : 'JANGAN buat bagian kalimat Penutup/Outro.';

  const prompt = `
    Anda adalah asisten AI profesional yang ahli dalam membuat naskah recap manga untuk channel YouTube (seperti alur cerita manga/manhwa).
    
    ${contextInfo}
    ${styleInstruction}
    ${lengthInstruction}
    
    Tugas Anda:
    1. Baca dan pahami isi dari gambar-gambar manga yang diberikan (urutkan berdasarkan urutan gambar).
    2. Tulis naskah recap dalam Bahasa Indonesia sesuai gaya bahasa yang diminta di atas.
    3. Struktur naskah harus mengikuti aturan ini:
       ${hookInstruction}
       - NARASI: Penjelasan alur cerita yang mengalir, sebutkan nama karakter jika ada, dan jelaskan aksi yang terjadi secara mendetail. 
       - CLIFFHANGER: Akhiran yang menggantung agar penonton ingin nonton part selanjutnya.
       ${outroInstruction}
    4. Pastikan alur cerita logis berdasarkan gambar.
    
    Berikan output berupa teks murni yang siap dibaca sebagai naskah video tanpa label label teknis (seperti [Hook], [Narasi], dll) kecuali diminta, pastikan mengalir secara natural.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          ...imageParts,
          { text: prompt }
        ]
      },
    });

    return response.text;
  } catch (err: any) {
    console.error("[v0] Gemini API error:", err);
    const message = err?.message || String(err);
    if (/API key|API_KEY|invalid|permission|401|403/i.test(message)) {
      throw new Error("INVALID_API_KEY");
    }
    throw new Error(message);
  }
}
