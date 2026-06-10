import { GoogleGenAI } from "@google/genai";

export async function generateRecap(
  images: { data: string; mimeType: string }[], 
  context?: { 
    title?: string; 
    chapter?: string; 
    style?: 'santai' | 'formal';
    includeHook?: boolean;
    includeOutro?: boolean;
    introStyle?: 'youtube' | 'topoint';
    minWords?: number;
    maxWords?: number;
    apiKey?: string;
    backupKey?: string;
    provider?: 'gemini' | 'openai';
    notes?: string;
  }
) {
  const provider = context?.provider || 'gemini';
  const apiKey = context?.apiKey || '';
  const backupKey = context?.backupKey || '';

  if (provider === 'gemini' && !apiKey) {
    throw new Error("MAAP CUY! Kunci API Google AI Studio belum diisi di Pengaturan API!");
  }
  if (provider === 'openai' && !backupKey) {
    throw new Error("MAAP CUY! Kunci API OpenAI Cadangan belum diisi di Pengaturan API!");
  }

  const contextInfo = (context?.title || context?.chapter) 
    ? `Manga ini berjudul "${context.title || 'Unknown'}" dan ini adalah Chapter ${context.chapter || 'N/A'}. ` 
    : '';

  const userNotes = context?.notes 
    ? `\n[PETUNJUK KARAKTER & DOKUMEN TAMBAHAN DARI USER]:\n${context.notes}\n(Gunakan catatan di atas sebagai acuan utama untuk mengidentifikasi nama karakter, hubungan mereka, dan arah alur cerita agar tidak keliru/terbalik!)`
    : '';

  const styleInstruction = context?.style === 'formal' 
    ? 'Gunakan gaya bahasa formal, baku, dan profesional seperti narasi dokumentari serius.'
    : `Gunakan gaya bahasa SANTAI, GAUL, dan SERU seperti YouTuber recap Indonesia yang interaktif dan asyik. 
       Ciri khas gaya santai yang diinginkan: gunakan kata ganti/slang santai seperti "cuy", "receh", "nyinyir", "gak apa-apa" tapi tetap fokus utama pada cerita.`;

  const hookInstruction = context?.includeHook 
    ? `- HOOK: Buat pembukaan pancingan alur yang menarik di 10 detik pertama. ${context?.introStyle === 'topoint' ? 'Gagasan intro harus sangat to-the-point dan lugas tanpa bertele-tele.' : 'Gagasan intro bergaya YouTube interaktif yang antusias.'}` 
    : 'JANGAN buat bagian Hook pembuka.';

  const outroInstruction = context?.includeOutro
    ? '- OUTRO: Buat kalimat penutup yang mengajak penonton berinteraksi (like/sub) dan berikan sedikit kesimpulan.'
    : 'JANGAN buat bagian kalimat Penutup/Outro.';

  const lengthInstruction = (context?.minWords || context?.maxWords)
    ? `PANJANG ATAU KELEBATAN NASKAH: Buat naskah dengan panjang sekitar ${context.minWords || 500} hingga ${context.maxWords || 1000} kata untuk kedalaman isi cerita.`
    : '';

  const prompt = `
    Anda adalah Script Writer ahli pembuat naskah recap alur cerita manga/manhwa Bahasa Indonesia untuk YouTube yang sangat akurat, detail, dan natural.
    
    ${contextInfo}
    ${userNotes}
    ${styleInstruction}
    ${lengthInstruction}
    
    ATURAN SANGAT KRITIS & WAJIB DIPATUHI (PENCAPAIAN DETAIL & KOMUNIKASI MAKSIMAL):
    1. SUDUT PANDANG NARATOR ORANG KETIGA:
       Tulis naskah seutuhnya dari sudut pandang narator (orang ketiga) yang mumpuni, yang sudah sangat mengerti dan memahami keseluruhan alur cerita ini dari awal hingga akhir. Ceritakan alur kisah secara mantap, percaya diri, dan mendalam.
    2. DILARANG KERAS MENYEBUT LABEL TEKNIS STRUKTUR GAMBAR:
       SANGAT HARAM menulis kata-kata transisional teknis komik/manga seperti: "di panel berikutnya", "pada panel atasnya", "kita lihat panel selanjutnya", "lanjut ke halaman berikutnya", "di gambar ini", to-the-point atau "di panel terakhir", dsb. Narasi harus 100% mengalir mulus sebagai satu kesatuan cerita kronologis yang utuh layaknya naskah film atau dongeng menarik, tanpa mengingatkan penonton bahwa ini adalah gambar panel komik.
    3. LARANGAN KERAS REPETISI DAN KATA-KATA VERBATIM:
       - JANGAN mengulang-ulang perkataan karakter yang sama secara bertutur-turut atau berulang-ulang.
       - Jangan menulis dialog langsung yang kaku (seperti "Aina berkata '...', lalu Hayato menjawabnya '...'"). Alih-alih menulis ucapan verbatim banyakan, parafrasekan seluruh maksud pembicaraan atau isi gelembung dialog tersebut dengan asyik dan mengalir ke dalam narasi (contoh: "Aina dengan ceria menggoda Hayato mengenai cuaca hari itu yang begitu cerah").
       - Jika mengutip ucapan penting, sebutkan sekali saja dengan cara yang mengalir natural tanpa pengulangan tak berguna.
    4. ALUR HARUS DETIL & BERURUTAN (JANGAN BOLEH DIRANGKUM / DIPADATKAN / DILEWATI):
       - Baca gambar manga SATU PER SATU secara sangat runtut dari adegan pertama hingga terakhir sesuai arah baca Jepang (Kanan ke Kiri).
       - Deskripsikan jalannya cerita secara mendalam halaman demi halaman, panel demi panel, adegan demi adegan. 
       - DILARANG MERANGKUM beberapa panel penting menjadi satu kesimpulan pendek. Semua tindakan kecil, perubahan ekspresi wajah, emosi karakter, dan alur percakapan wajib diceritakan dengan lengkap agar video berdurasi panjang dan penonton mengerti ceritanya secara utuh.
    5. AJUKAN SELURUH BUBBLE TEKS / DIALOG SECARA INTEGRAL:
       - Pastikan setiap balon percakapan, monolog dalam pikiran karakter, atau teks narasi kotak dalam gambar diceritakan ke dalam naskah. Jangan ada satu pun gelembung teks yang tidak diceritakan!
    6. ANTI-LEBAY & ANTI-PUITIS FLUFF:
       - Gunakan bahasa yang natural, seru, dan asyik. DILARANG menggunakan kata-kata bergaya puitis lebay, puitis melodramatis, filosofis berbunga-bunga, atau terlalu puitis metaforis (contoh salah yang dilarang: "meredam takdir dalam sunyi", "gulita kepedihan", "tatapan yang merengkuh dimensi jiwa", "senandung air mata"). Cukup ceritakan tindakan fisik, emosi riil, dan kejadian sesuai visual secara lugas, asyik, dan hidup!
    7. CEGAH REVERSAL / PERUBAHAN AKSI YANG TERBALIK:
       - Analisis visual dengan saksama untuk memastikan siapa pelaku tindakan (subjek) murni dan siapa penerimanya (objek).
       - Perhatikan arah runcing balon teks untuk menentukan siapa yang berbicara.
       - Contoh krusial: Jika di gambar Aina memegang dadanya sendiri, jangan menulis "Aina memegang dada Hayato". Pastikan subjek dan objek aksi fisik benar-benar akurat sesuai gambar!
    8. JAGA KONSISTENSI NAMA & HUBUNGAN KARAKTER:
       - Gunakan identitas nama karakter secara konsisten sesuai petunjuk dari user. Jangan gonta-ganti sebutan karakter di tengah cerita.
    9. ABAIKAN SFX:
       - Jangan menyalin tulisan efek suara (seperti "Dush!", "Cring!"). Cukup deskripsikan aksi gerakannya secara dramatis dan seru di naskah Anda.
    10. DILARANG JELASKAN DETAIL FISIK SEPERTI ALT-TEXT:
       - JANGAN mendeskripsikan secara literal tampilan visual luar karakter layaknya panduan alt-text penonton tunanetra (contoh yang dilarang keras: "seorang gadis dengan rambut gelap sebahu dengan poni miring memegang tangannya", "gasis berambut pirang mengenakan seragam sekolah dengan pita putih", "anak laki-laki dengan bandana di kepala", dsb).
       - Tugas Anda adalah menulis ALUR CERITA (narasi kejadian & dramatisasi scene), bukan membedah visual gambarnya secara kaku atau deskriptif dingin. Langsung gunakan nama karakter secara relevan saat menceritakan tindakan, perasaan, dan monolog mereka secara mengalir!
    
    Struktur hasil naskah harus mengalir seutuhnya sebagai berikut:
    ${hookInstruction}
    - NARASI: Alur naskah yang sangat panjang, padat detail panel demi panel tanpa ada adegan yang diringkas atau dilewati, diceritakan secara seru dan hidup dari sudut pandang orang ketiga.
    - CLIFFHANGER: Kalimat penutup part ini yang menggantung dan bikin penasaran tanpa merusak suasana.
    ${outroInstruction}
    
    Keluaran harus murni berupa teks naskah Bahasa Indonesia siap baca (tanpa menyertakan tanda rujukan [Gelembung 1], [Panel 2], atau label-label teknis di tengah narasi seperti [NARASI] atau [CLIFFHANGER]), mengalir mulus dari awal sampai akhir.
  `;

  if (provider === 'gemini') {
    const ai = new GoogleGenAI({ 
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    try {
      const imageParts = images.map(img => {
        const dataString = img.data || "";
        const base64Data = dataString.includes(',') ? dataString.split(',')[1] : dataString;
        return {
          inlineData: {
            data: base64Data,
            mimeType: img.mimeType
          }
        };
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: [...imageParts, { text: prompt }] },
      });
      return response.text;
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      const errorMessage = error?.message || "";
      if (errorMessage.includes("API_KEY_INVALID") || errorMessage.includes("invalid key")) {
        throw new Error("Kunci API Gemini tidak valid. Mohon periksa kembali kunci API Anda di menu Pengaturan.");
      }
      if (errorMessage.includes("429") || errorMessage.includes("QUOTA")) {
        throw new Error("Kuota API Gemini telah habis atau limit rate-limit tercapai. Silakan coba beberapa saat lagi.");
      }
      throw new Error(errorMessage || "Terjadi kesalahan saat memproses naskah dengan Gemini.");
    }
  } else {
    // OpenAI provider
    try {
      const imageParts = images.map(img => {
        const dataString = img.data || "";
        const base64Data = dataString.includes(',') ? dataString.split(',')[1] : dataString;
        return {
          type: "image_url" as const,
          image_url: {
            url: `data:${img.mimeType};base64,${base64Data}`
          }
        };
      });

      const body = {
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: prompt
              },
              ...imageParts
            ]
          }
        ],
        max_tokens: 2000
      };

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${backupKey}`
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        throw new Error(errorJson?.error?.message || `HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      return data.choices?.[0]?.message?.content || "Gagal membuat naskah dengan OpenAI.";
    } catch (error: any) {
      console.error("OpenAI API Error:", error);
      throw new Error(error?.message || "Terjadi kesalahan saat menghubungi API OpenAI Cadangan.");
    }
  }
}
