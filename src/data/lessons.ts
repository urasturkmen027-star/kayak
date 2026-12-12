import type { Level } from '../types';

export interface Lesson {
  id: string;
  level: Level;
  title: string;
  icon: string;
  minutes: number;
  summary: string;
  /** Video alanı: gerçek ders videoları eklenene kadar arama bağlantısı */
  videoQuery: string;
  steps: string[];
  mistakes: string[];
  tip?: string;
  badge?: string;
}

export const LESSONS: Lesson[] = [
  // ---- Başlangıç ----
  {
    id: 'ekipman',
    level: 'baslangic',
    title: 'Ekipman giyme',
    icon: '🥾',
    minutes: 6,
    summary: 'Botları, kaskı ve kayakları doğru giymek hem konfor hem güvenlik için ilk adım.',
    videoQuery: 'kayak botu nasıl giyilir kayak bağlama',
    steps: [
      'Tek kat ince kayak çorabı giy; çorapta kırışıklık kalmasın, pantolon paçasını botun içine sokma.',
      'Botun dilini öne çek, ayağını topuk yerine oturana kadar it; tokaları alttan üste doğru kapat.',
      'Kaskın çene kayışını iki parmak sığacak şekilde ayarla, gözlüğü kaskın üstüne tak.',
      'Kayağı düz zemine koy; önce botun burnunu bağlamanın önüne yerleştir, sonra topuğu sertçe bastır. “Klik” sesini duy.',
      'Çıkarmak için baton ucuyla bağlamanın arka kolunu aşağı bastır.',
    ],
    mistakes: ['Botun içinde kalın veya iki kat çorap giymek (ayak üşür, kramp girer).', 'Tokaları gevşek bırakmak: kayak kontrolü kaybolur.', 'Bağlamanın üstünde kar/buz varken basmak.'],
    tip: 'Botu gece sıcak bir yerde kurut; sabah soğuk bot giymek çok daha zordur.',
  },
  {
    id: 'dusme-kalkma',
    level: 'baslangic',
    title: 'Düşme ve kalkma',
    icon: '🤸',
    minutes: 5,
    summary: 'Herkes düşer. Güvenli düşmek ve kolay kalkmak öğrenilecek ilk beceridir.',
    videoQuery: 'kayakta düştükten sonra nasıl kalkılır',
    steps: [
      'Dengeni kaybettiğini hissedince kollarını önde tut ve kalçanın yan tarafına doğru otur; elinle kendini durdurmaya çalışma.',
      'Durduktan sonra kayaklarını eğime dik (yatay) çevir, böylece kaymazsın.',
      'Kayakları kalçanın altına çek, tepe tarafındaki elinle kara bastır.',
      'Batonları birleştirip aşağı taraftan destek al ve kalçanı kayakların üstüne kaldırarak ayağa kalk.',
    ],
    mistakes: ['Geriye doğru düşüp kayakların üzerine oturmak.', 'Kayaklar eğimden aşağı bakarken kalkmaya çalışmak.', 'Düşerken kolu gerip bilekle yere çarpmak.'],
  },
  {
    id: 'kar-sapani',
    level: 'baslangic',
    title: 'Kar sapanı',
    icon: '🔺',
    minutes: 8,
    summary: 'Kayak uçlarını birleştirip arkalarını açarak yapılan “pizza” pozisyonu; yavaşlamanın temeli.',
    videoQuery: 'kar sapanı kayak pizza pozisyonu',
    steps: [
      'Hafif eğimli alanda dur; dizlerini hafifçe bük, ağırlığını iki ayağa eşit ver.',
      'Kayak uçlarını birbirine yaklaştır (dokundurma), arkalarını aç: üçgen ya da “pizza” şekli.',
      'Kayakların iç kenarlarını kara hafifçe bastırarak kaymaya başla.',
      'Üçgeni büyüttükçe yavaşlar, küçülttükçe hızlanırsın. Birkaç kez tekrarla.',
    ],
    mistakes: ['Kayak uçlarının üst üste binmesi (çaprazlama).', 'Geriye yaslanmak: kontrol azalır, hız artar.', 'Aşağıya değil kayak uçlarına bakmak.'],
    badge: 'ilk-kar-sapani',
  },
  {
    id: 'durma',
    level: 'baslangic',
    title: 'Durma',
    icon: '✋',
    minutes: 6,
    summary: 'Kar sapanıyla kontrollü durmak; kalabalık pistte en önemli güvenlik becerisi.',
    videoQuery: 'kayakta nasıl durulur kar sapanı ile durma',
    steps: [
      'Kar sapanı pozisyonunda yavaşça kay.',
      'Topuklarını dışarı it ve üçgeni genişlet; iç kenarlara daha fazla bas.',
      'Dizler hafif bükülü, gövde dik ve öne dönük kalsın.',
      'Tamamen durunca kayakları eğime dik çevirerek bekle.',
    ],
    mistakes: ['Panikleyip arkaya oturmak.', 'Durmak için batonları kara saplamak (bilek sakatlığı).'],
  },
  {
    id: 'ilk-donus',
    level: 'baslangic',
    title: 'İlk dönüş',
    icon: '↪️',
    minutes: 10,
    summary: 'Kar sapanı pozisyonunda ağırlık aktararak sağa ve sola dönmek.',
    videoQuery: 'kar sapanı dönüş başlangıç kayak dersi',
    steps: [
      'Kar sapanı pozisyonunda düz kay.',
      'Sola dönmek için ağırlığını sağ ayağına ver; sağ kayak seni sola taşır.',
      'Dönüş bitince ağırlığı iki ayağa eşitle, sonra sola bas ve sağa dön.',
      'Dönüşleri bağlayarak “S” çiz; her dönüşün sonunda hızın azalsın.',
    ],
    mistakes: ['Omuzla dönmeye çalışmak yerine ağırlığı aktarmamak.', 'Dönüşü yarım bırakıp eğimden aşağı hızlanmak.'],
    badge: 'ilk-donus',
  },
  // ---- Orta ----
  {
    id: 'paralel-donus',
    level: 'orta',
    title: 'Paralel dönüş',
    icon: '〰️',
    minutes: 12,
    summary: 'Kayaklar paralelken dönmek: daha akıcı, daha az yorucu kayış.',
    videoQuery: 'paralel dönüş kayak dersi',
    steps: [
      'Mavi pistte, kar sapanıyla dönüşe başla.',
      'Dönüşün ortasında iç kayağı dış kayağa paralel olacak şekilde çek.',
      'Dizlerini ve ayak bileklerini dönüş yönüne yatır; kenarları kullan.',
      'Batonu dönüşün başında hafifçe kara değdir (baton vuruşu), ritim kazan.',
      'Zamanla kar sapanı aşamasını kısaltıp tamamen paralel dön.',
    ],
    mistakes: ['Kalçayı geride bırakmak (arkaya oturmak).', 'Üst gövdeyi dönüşe çevirmek; gövde eğime bakmalı.', 'Kayakları çok açık tutmak.'],
    badge: 'paralel-ustasi',
  },
  {
    id: 'hiz-kontrolu',
    level: 'orta',
    title: 'Hız kontrolü',
    icon: '🎚️',
    minutes: 10,
    summary: 'Dönüş şekliyle hızını ayarlamak; frene değil hatta güvenmek.',
    videoQuery: 'kayakta hız kontrolü dönüş şekli',
    steps: [
      'Dönüşleri eğim hattından tam çıkacak şekilde (yarım daire) bitir: hız düşer.',
      'Kısa ve sık dönüşlerle dik bölümlerde hızını sabit tut.',
      'Hızlanınca dönüşü daha çok yukarı doğru tamamla.',
      'Gerekirse yana kayma (yanlama) ile kontrollü fren yap.',
    ],
    mistakes: ['Düz eğim hattında uzun süre kaymak.', 'Sadece kar sapanıyla fren yapmaya çalışmak (dizler yorulur).'],
  },
  {
    id: 'kirmizi-pist',
    level: 'orta',
    title: 'Kırmızı piste geçiş',
    icon: '🟥',
    minutes: 10,
    summary: 'Dik ve dar bölümlere hazırlık; ne zaman hazır olduğunu anlamak.',
    videoQuery: 'kırmızı pist kayak teknik dik eğim',
    steps: [
      'Mavi pistlerde paralel dönüşü rahatça ve kontrollü yapabildiğinden emin ol.',
      'Kırmızı pisti önce yukarıdan incele; en dik bölümü ve kaçış yollarını belirle.',
      'Dik bölümlerde kısa dönüşler yap, ağırlığını öne ver, aşağıya bak.',
      'Yorulunca pist kenarında güvenli ve görünür bir yerde dur.',
    ],
    mistakes: ['Yorgunken son inişi kırmızıdan yapmak.', 'Pistin ortasında, kör noktada durmak.'],
    badge: 'kirmizi-pist-cesuru',
  },
  // ---- İleri ----
  {
    id: 'carving',
    level: 'ileri',
    title: 'Carving',
    icon: '🌀',
    minutes: 14,
    summary: 'Kayakların kenarlarıyla kar üzerinde temiz bir iz çizerek, savrulmadan dönmek.',
    videoQuery: 'carving kayak tekniği',
    steps: [
      'Geniş ve sert zeminli bir pistte orta hızda başla.',
      'Ayakları kalça genişliğinde aç, ağırlık hafif öne.',
      'Dizleri ve kalçayı dönüş yönüne yatır; kayaklar kenar üzerinde kalsın, savurma.',
      'Arkana bak: karda iki ince çizgi görmelisin.',
      'Dönüşten dönüşe kenar değiştirerek ritmi koru.',
    ],
    mistakes: ['Kayağın arkasını savurmak (skidding).', 'İç kola yaslanıp kalçayı düşürmek.', 'Kalabalık pistte geniş carving yapmak.'],
    badge: 'carving-ustasi',
  },
  {
    id: 'pist-disi',
    level: 'ileri',
    title: 'Pist dışı güvenliği',
    icon: '🦺',
    minutes: 12,
    summary: 'İşaretli pistlerin dışına çıkmadan önce bilinmesi gerekenler. Çığ riski ciddidir.',
    videoQuery: 'pist dışı kayak güvenliği çığ ekipmanı',
    steps: [
      'Günün çığ riski uyarısını kontrol et (Hava sekmesindeki uyarılar). Risk yüksekse çıkma.',
      'Asla yalnız gitme; çığ vericisi (transceiver), kürek ve sonda olmadan pist dışına girme.',
      'Kayak devriyesinin kapattığı alanlara girmek yasak ve tehlikelidir.',
      'Grup sekmesinde konum paylaşımını açık tut; plânını birine haber ver.',
    ],
    mistakes: ['Taze kar yağışından hemen sonra dik yamaçlara girmek.', 'Telefon pilini bitirmek (soğukta hızlı biter).', 'Başkalarının izini körü körüne takip etmek.'],
    badge: 'guvenlik-bilinci',
  },
  {
    id: 'siyah-pist',
    level: 'ileri',
    title: 'Siyah pist',
    icon: '⬛',
    minutes: 12,
    summary: 'En dik pistlerde güvenle kaymak: kısa dönüşler, sağlam kenar, net plan.',
    videoQuery: 'siyah pist kayak dik eğim kısa dönüş',
    steps: [
      'Kırmızı pistlerde kısa dönüşleri sorunsuz yaptığından emin ol.',
      'Pistin başında dur, hattını plânla; buzlu bölümleri belirle.',
      'Gövdeni eğim aşağı yönde sabit tut, dönüşleri bacaklarla yap.',
      'Batonu her dönüşte net vur; ritmini kaybedersen yanlama ile hızını düşür.',
    ],
    mistakes: ['Korkup geriye yaslanmak.', 'Buzlu bölümde kenara yeterince basmamak.'],
    badge: 'siyah-pist-kurdu',
  },
];

export interface Badge {
  id: string;
  title: string;
  icon: string;
  description: string;
  source: 'ders' | 'takip';
}

export const BADGES: Badge[] = [
  { id: 'ilk-kar-sapani', title: 'İlk Kar Sapanı', icon: '🔺', description: 'Kar sapanı dersini tamamla', source: 'ders' },
  { id: 'ilk-donus', title: 'İlk Dönüş', icon: '↪️', description: 'İlk dönüş dersini tamamla', source: 'ders' },
  { id: 'baslangic-mezunu', title: 'Başlangıç Mezunu', icon: '🎓', description: 'Tüm başlangıç derslerini bitir', source: 'ders' },
  { id: 'paralel-ustasi', title: 'Paralel Ustası', icon: '〰️', description: 'Paralel dönüş dersini tamamla', source: 'ders' },
  { id: 'kirmizi-pist-cesuru', title: 'Kırmızı Pist Cesuru', icon: '🟥', description: 'Kırmızı pist dersini tamamla', source: 'ders' },
  { id: 'orta-mezunu', title: 'Orta Seviye Mezunu', icon: '🥈', description: 'Tüm orta seviye dersleri bitir', source: 'ders' },
  { id: 'carving-ustasi', title: 'Carving Ustası', icon: '🌀', description: 'Carving dersini tamamla', source: 'ders' },
  { id: 'guvenlik-bilinci', title: 'Güvenlik Bilinci', icon: '🦺', description: 'Pist dışı güvenliği dersini tamamla', source: 'ders' },
  { id: 'siyah-pist-kurdu', title: 'Siyah Pist Kurdu', icon: '⬛', description: 'Siyah pist dersini tamamla', source: 'ders' },
  { id: 'ileri-mezunu', title: 'İleri Seviye Mezunu', icon: '🥇', description: 'Tüm ileri seviye dersleri bitir', source: 'ders' },
  { id: 'ilk-gun', title: 'İlk Kayak Günü', icon: '🎿', description: 'Takip ile ilk gününü kaydet', source: 'takip' },
  { id: 'mavi-pist-fatihi', title: 'Mavi Pist Fatihi', icon: '🟦', description: 'Mavi pistlerde toplam 5 iniş yap', source: 'takip' },
  { id: 'on-inis', title: 'Günde 10 İniş', icon: '🔟', description: 'Bir günde 10 iniş yap', source: 'takip' },
  { id: 'bin-metre', title: '1000 m İniş', icon: '📉', description: 'Bir günde 1000 m irtifa kaybet', source: 'takip' },
  { id: 'hiz-tutkunu', title: 'Hız Tutkunu', icon: '🚀', description: '60 km/sa hıza ulaş', source: 'takip' },
  { id: '100-km', title: '100 km Kulübü', icon: '💯', description: 'Sezonda toplam 100 km kay', source: 'takip' },
];
