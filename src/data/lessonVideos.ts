/**
 * Ders videoları: uygulama içinde çizilen, altyazılı animasyon klipleri.
 * Her sahne ya pistte yukarıdan görülen bir kayakçı hareketi ("slope") ya da
 * büyük simgeli bir bilgi kartıdır ("card"). İnternet gerektirmez.
 */

export type SlopeColor = 'green' | 'blue' | 'red' | 'black';

export interface SlopeScene {
  kind: 'slope';
  dur: number; // saniye
  caption: string;
  /** Dönüş sayısı (0 = düz iniş) */
  turns: number;
  /** Dönüş genişliği (görüntü birimi, pist genişliği ~320) */
  amp?: number;
  /** Dönüşü yukarı doğru bitirme oranı 0..0.95 (yüksek = daha çok yavaşlar) */
  finish?: number;
  /** Kayak duruşu: kar sapanı açısı (derece) ya da paralel */
  stance: 'wedge' | 'parallel';
  wedge?: number;
  /** Kar sapanı açısı sahne sonunda bu değere büyür (durma) */
  wedgeTo?: number;
  /** Sahne sonunda tamamen durur */
  stop?: boolean;
  /** Kayaklar yol yerine eğime dik durur (yanlama) */
  across?: boolean;
  /** Kayak arkasını savurma (derece) – carving hatası */
  skid?: number;
  /** Kayak uçları çaprazlanır – kar sapanı hatası */
  cross?: boolean;
  /** Kar üzerindeki iz tipi */
  trail: 'wedge' | 'parallel' | 'carve' | 'none';
  slope: SlopeColor;
  verdict?: 'dogru' | 'yanlis';
  /** Gövde dönüş içine yatar (carving) */
  lean?: boolean;
  /** Dönüş başlarında baton vuruşu gösterilir */
  pole?: boolean;
}

export interface CardScene {
  kind: 'card';
  dur: number;
  caption: string;
  icon: string;
  title: string;
  verdict?: 'dogru' | 'yanlis';
}

export type VideoScene = SlopeScene | CardScene;

export interface LessonVideo {
  scenes: VideoScene[];
}

export function videoDuration(v: LessonVideo): number {
  return v.scenes.reduce((a, s) => a + s.dur, 0);
}

export const LESSON_VIDEOS: Record<string, LessonVideo> = {
  ekipman: {
    scenes: [
      { kind: 'card', dur: 4, icon: '🧦', title: 'Tek kat ince çorap', caption: 'Kırışıksız tek kat kayak çorabı giy. Paçayı botun içine sokma.' },
      { kind: 'card', dur: 4.5, icon: '🥾', title: 'Topuk yerine otursun', caption: 'Botun dilini öne çek, topuğunu oturt; tokaları alttan üste kapat.' },
      { kind: 'card', dur: 4, icon: '⛑️', title: 'Kask + gözlük', caption: 'Çene kayışına iki parmak sığsın; gözlük kaskın üstünde dursun.' },
      { kind: 'card', dur: 4.5, icon: '🎿', title: 'Önce burun, sonra topuk', caption: 'Bot burnunu bağlamaya yerleştir, topuğa sertçe bas: “klik” sesini duy.' },
      { kind: 'card', dur: 4, icon: '🔓', title: 'Çıkarırken', caption: 'Baton ucuyla bağlamanın arka kolunu aşağı bastır.' },
      { kind: 'card', dur: 4, icon: '❌', title: 'İki kat çorap', caption: 'Kalın ya da iki kat çorap ayağı üşütür, kramp yapar.', verdict: 'yanlis' },
    ],
  },
  'dusme-kalkma': {
    scenes: [
      { kind: 'card', dur: 4.5, icon: '🪑', title: 'Yana otur', caption: 'Dengeni kaybedince kollar önde, kalçanın yanına otur. Elle kendini durdurma.' },
      { kind: 'slope', dur: 4.5, caption: 'Durunca kayakları eğime dik çevir; böylece kaymazsın.', turns: 0, stance: 'parallel', across: true, stop: true, trail: 'none', slope: 'green', verdict: 'dogru' },
      { kind: 'card', dur: 4.5, icon: '✋', title: 'Kayaklar kalçanın altına', caption: 'Kayakları altına çek, tepe tarafındaki elinle kara bastır.' },
      { kind: 'card', dur: 4.5, icon: '🧍', title: 'Batonlardan destek al', caption: 'Batonları birleştir, aşağıdan destek al, kalçanı kayakların üstüne kaldır.' },
      { kind: 'card', dur: 4, icon: '⚠️', title: 'Kayaklar aşağı bakarken kalkma', caption: 'Kayaklar eğimden aşağı bakarken kalkarsan tekrar kayarsın.', verdict: 'yanlis' },
    ],
  },
  'kar-sapani': {
    scenes: [
      { kind: 'slope', dur: 5, caption: 'Uçları yaklaştır, arkaları aç: üçgen ya da “pizza” şekli.', turns: 0, stance: 'wedge', wedge: 16, trail: 'wedge', slope: 'green' },
      { kind: 'slope', dur: 5, caption: 'Üçgeni büyüt: iç kenarlar karı süpürür, yavaşlarsın.', turns: 0, stance: 'wedge', wedge: 12, wedgeTo: 24, trail: 'wedge', slope: 'green', verdict: 'dogru' },
      { kind: 'slope', dur: 4.5, caption: 'Üçgeni küçült: daha hızlı kayarsın.', turns: 0, stance: 'wedge', wedge: 22, wedgeTo: 9, trail: 'wedge', slope: 'green' },
      { kind: 'slope', dur: 4.5, caption: 'Kayak uçları üst üste binmesin (çaprazlama).', turns: 0, stance: 'wedge', wedge: 22, cross: true, trail: 'wedge', slope: 'green', verdict: 'yanlis' },
    ],
  },
  durma: {
    scenes: [
      { kind: 'slope', dur: 4, caption: 'Kar sapanı pozisyonunda yavaşça kay.', turns: 0, stance: 'wedge', wedge: 14, trail: 'wedge', slope: 'green' },
      { kind: 'slope', dur: 6, caption: 'Topukları dışarı it, üçgeni genişlet, iç kenarlara bas… ve dur.', turns: 0, stance: 'wedge', wedge: 14, wedgeTo: 28, stop: true, trail: 'wedge', slope: 'green', verdict: 'dogru' },
      { kind: 'slope', dur: 4.5, caption: 'Durunca kayakları eğime dik çevirip bekle.', turns: 0, stance: 'parallel', across: true, stop: true, trail: 'none', slope: 'green' },
      { kind: 'card', dur: 4, icon: '🚫', title: 'Batonu kara saplama', caption: 'Durmak için batonu kara saplamak bilek sakatlığına yol açar.', verdict: 'yanlis' },
    ],
  },
  'ilk-donus': {
    scenes: [
      { kind: 'slope', dur: 4, caption: 'Kar sapanı pozisyonunda düz kay.', turns: 0, stance: 'wedge', wedge: 15, trail: 'wedge', slope: 'green' },
      { kind: 'slope', dur: 5, caption: 'Sağ ayağına bas: sağ kayak seni sola taşır.', turns: 1, amp: 70, finish: 0.3, stance: 'wedge', wedge: 15, trail: 'wedge', slope: 'green' },
      { kind: 'slope', dur: 8, caption: 'Ağırlığı eşitle, sonra öbür ayağa bas. Dönüşleri bağla: “S” çiz.', turns: 3, amp: 80, finish: 0.45, stance: 'wedge', wedge: 15, trail: 'wedge', slope: 'green', verdict: 'dogru' },
      { kind: 'slope', dur: 4.5, caption: 'Dönüşü yarım bırakırsan eğimden aşağı hızlanırsın.', turns: 1, amp: 35, finish: 0, stance: 'wedge', wedge: 10, trail: 'wedge', slope: 'green', verdict: 'yanlis' },
    ],
  },
  'paralel-donus': {
    scenes: [
      { kind: 'slope', dur: 5, caption: 'Mavi pistte kar sapanıyla dönüşe başla.', turns: 2, amp: 80, finish: 0.4, stance: 'wedge', wedge: 13, trail: 'wedge', slope: 'blue' },
      { kind: 'slope', dur: 6, caption: 'Dönüşün ortasında iç kayağı dışa paralel çek; dizleri dönüşe yatır.', turns: 2, amp: 85, finish: 0.4, stance: 'parallel', trail: 'parallel', slope: 'blue' },
      { kind: 'slope', dur: 7, caption: 'Her dönüşün başında batonu hafifçe kara değdir: ritim.', turns: 3, amp: 80, finish: 0.4, stance: 'parallel', trail: 'parallel', slope: 'blue', pole: true, verdict: 'dogru' },
      { kind: 'card', dur: 4, icon: '🙅', title: 'Gövdeyle dönme', caption: 'Üst gövdeyi dönüşe çevirme; gövde eğim aşağı baksın, bacaklar dönsün.', verdict: 'yanlis' },
    ],
  },
  'hiz-kontrolu': {
    scenes: [
      { kind: 'slope', dur: 5, caption: 'Eğim hattında düz kayarsan hızın sürekli artar.', turns: 0, stance: 'parallel', trail: 'parallel', slope: 'blue', verdict: 'yanlis' },
      { kind: 'slope', dur: 7, caption: 'Dönüşü yarım daire tamamla, biraz yukarı bitir: hız düşer.', turns: 3, amp: 115, finish: 0.9, stance: 'parallel', trail: 'parallel', slope: 'blue', verdict: 'dogru' },
      { kind: 'slope', dur: 6, caption: 'Dik bölümde kısa ve sık dönüşlerle hızını sabit tut.', turns: 6, amp: 45, finish: 0.55, stance: 'parallel', trail: 'parallel', slope: 'red', pole: true },
      { kind: 'slope', dur: 5, caption: 'Gerekirse yanlama: kayaklar eğime dik, kontrollü kay.', turns: 0, stance: 'parallel', across: true, stop: true, trail: 'wedge', slope: 'red' },
    ],
  },
  'kirmizi-pist': {
    scenes: [
      { kind: 'card', dur: 4.5, icon: '🟦', title: 'Önce mavide rahat ol', caption: 'Paralel dönüşü mavi pistte kontrollü yapabildiğinden emin ol.' },
      { kind: 'card', dur: 4.5, icon: '👀', title: 'Yukarıdan incele', caption: 'En dik bölümü ve kaçış yollarını iniş öncesi belirle.' },
      { kind: 'slope', dur: 7, caption: 'Dik bölümde kısa dönüşler, ağırlık önde, gözler aşağıda.', turns: 6, amp: 50, finish: 0.55, stance: 'parallel', trail: 'parallel', slope: 'red', pole: true, verdict: 'dogru' },
      { kind: 'card', dur: 4, icon: '🙈', title: 'Kör noktada durma', caption: 'Yorulunca pist kenarında, yukarıdan görünen bir yerde dur.', verdict: 'yanlis' },
    ],
  },
  carving: {
    scenes: [
      { kind: 'slope', dur: 6, caption: 'Ayaklar kalça genişliğinde, ağırlık hafif önde, orta hız.', turns: 2, amp: 100, finish: 0.35, stance: 'parallel', trail: 'carve', slope: 'red', lean: true },
      { kind: 'slope', dur: 7, caption: 'Diz ve kalçayı dönüşe yatır; karda iki ince çizgi kalsın.', turns: 3, amp: 110, finish: 0.35, stance: 'parallel', trail: 'carve', slope: 'red', lean: true, verdict: 'dogru' },
      { kind: 'slope', dur: 5.5, caption: 'Kayağın arkasını savurma (skidding): iz geniş ve dağınık olur.', turns: 2, amp: 90, finish: 0.5, stance: 'parallel', skid: 28, trail: 'wedge', slope: 'red', verdict: 'yanlis' },
    ],
  },
  'pist-disi': {
    scenes: [
      { kind: 'card', dur: 4.5, icon: '⚠️', title: 'Çığ riskini kontrol et', caption: 'Günün çığ uyarısına bak. Risk yüksekse pist dışına çıkma.' },
      { kind: 'card', dur: 5, icon: '📡', title: 'Verici · kürek · sonda', caption: 'Bu üçlü olmadan ve yalnız başına asla pist dışına girme.' },
      { kind: 'card', dur: 4.5, icon: '⛔', title: 'Kapalı alan = yasak', caption: 'Kayak devriyesinin kapattığı alanlara girmek yasak ve tehlikelidir.' },
      { kind: 'card', dur: 4.5, icon: '📍', title: 'Konumunu paylaş', caption: 'Grup sekmesinde konum paylaşımını açık tut, plânını birine haber ver.' },
      { kind: 'card', dur: 4, icon: '🔋', title: 'Pil biterse yalnız kalırsın', caption: 'Soğukta pil hızlı biter; telefonu iç cebinde taşı.', verdict: 'yanlis' },
    ],
  },
  'siyah-pist': {
    scenes: [
      { kind: 'card', dur: 4.5, icon: '🗺️', title: 'Hattını plânla', caption: 'Pistin başında dur; buzlu bölümleri ve hattını belirle.' },
      { kind: 'slope', dur: 7.5, caption: 'Gövde eğim aşağı sabit; dönüşleri bacaklarla yap, batonu net vur.', turns: 8, amp: 38, finish: 0.6, stance: 'parallel', trail: 'parallel', slope: 'black', pole: true, verdict: 'dogru' },
      { kind: 'slope', dur: 5, caption: 'Ritmi kaybedersen yanlama ile hızını düşür.', turns: 0, stance: 'parallel', across: true, stop: true, trail: 'wedge', slope: 'black' },
      { kind: 'card', dur: 4, icon: '😨', title: 'Geriye yaslanma', caption: 'Korkup arkaya oturunca kayaklar kontrolden çıkar; ağırlık önde kalsın.', verdict: 'yanlis' },
    ],
  },
};
