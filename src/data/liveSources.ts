// Canlı ve resmî bilgi kaynakları. Burada yalnızca kaynakların kendi sunduğu, yerleştirilmesine
// izin verilen içerikler (ücretsiz durum rozeti) ve bağlantılar vardır; başka sitelerin verisi
// kazınmaz (uludaginfo.com kullanım koşulları otomatik veri çekmeyi yasaklar).

export interface LiveLink {
  label: string;
  detail: string;
  url: string;
  icon: string;
}

export interface LiveSource {
  /** kayakmerkezleri.com.tr ücretsiz kar/hava/lift rozeti (saatlik güncellenir) */
  widgetSlug?: string;
  /** Rozet koşulu: altındaki bağlantı kaldırılmaz */
  widgetLinkText?: string;
  links: LiveLink[];
}

const km = (slug: string) => `https://www.kayakmerkezleri.com.tr/tr/kayak-merkezleri/${slug}`;

export const LIVE_SOURCES: Record<string, LiveSource> = {
  uludag: {
    widgetSlug: 'uludag',
    widgetLinkText: 'Uludağ Kayak Merkezi kar durumu · kayakmerkezleri.com.tr',
    links: [
      { icon: '📷', label: 'Canlı kameralar', detail: '15 noktadan görüntü · uludaginfo.com', url: 'https://www.uludaginfo.com/tr/webcam' },
      { icon: '🚡', label: 'Lift durumu', detail: 'Anlık açık/kapalı · uludaginfo.com', url: 'https://www.uludaginfo.com/tr/liftler' },
      { icon: '🎟️', label: 'Skipass satın al', detail: 'Uludağ Kayak Merkezi resmî satış', url: 'https://uludag.axess.shop/tr/products/tickets/Quantity/864/2/1081' },
      { icon: '🚠', label: 'Bursa teleferiği', detail: 'Saatler ve fiyatlar · uludaginfo.com', url: 'https://www.uludaginfo.com/tr/teleferik' },
      { icon: '🗞️', label: 'Uludağ haberleri', detail: 'Sezon ve etkinlik duyuruları', url: 'https://www.uludaginfo.com/tr/haberler' },
    ],
  },
  palandoken: {
    widgetSlug: 'ejder3200',
    widgetLinkText: 'Palandöken Ejder 3200 kar durumu · kayakmerkezleri.com.tr',
    links: [{ icon: '❄️', label: 'Kar ve pist raporu', detail: 'Ejder 3200 · kayakmerkezleri.com.tr', url: km('ejder3200') }],
  },
  erciyes: {
    widgetSlug: 'erciyes',
    widgetLinkText: 'Erciyes Kayak Merkezi kar durumu · kayakmerkezleri.com.tr',
    links: [{ icon: '❄️', label: 'Kar ve pist raporu', detail: 'kayakmerkezleri.com.tr', url: km('erciyes') }],
  },
  kartalkaya: {
    widgetSlug: 'kartalkaya',
    widgetLinkText: 'Kartalkaya Kayak Merkezi kar durumu · kayakmerkezleri.com.tr',
    links: [{ icon: '❄️', label: 'Kar ve pist raporu', detail: 'kayakmerkezleri.com.tr', url: km('kartalkaya') }],
  },
  sarikamis: {
    widgetSlug: 'sarikamis',
    widgetLinkText: 'Sarıkamış Kayak Merkezi kar durumu · kayakmerkezleri.com.tr',
    links: [{ icon: '❄️', label: 'Kar ve pist raporu', detail: 'kayakmerkezleri.com.tr', url: km('sarikamis') }],
  },
  davraz: {
    widgetSlug: 'davraz',
    widgetLinkText: 'Davraz Kayak Merkezi kar durumu · kayakmerkezleri.com.tr',
    links: [{ icon: '❄️', label: 'Kar ve pist raporu', detail: 'kayakmerkezleri.com.tr', url: km('davraz') }],
  },
  ilgaz: { links: [] },
};

/** Her merkez için geçerli kamu kaynakları */
export const PUBLIC_LINKS: LiveLink[] = [
  { icon: '🛣️', label: 'Yol durumu', detail: 'Karayolları Genel Müdürlüğü', url: 'https://www.kgm.gov.tr' },
  { icon: '🌨️', label: 'Meteoroloji uyarıları', detail: 'MGM resmî tahmin ve uyarılar', url: 'https://www.mgm.gov.tr' },
];

export function widgetUrl(slug: string) {
  return `https://www.kayakmerkezleri.com.tr/widget/${slug}?dil=tr`;
}
export function widgetPageUrl(slug: string) {
  return km(slug);
}
