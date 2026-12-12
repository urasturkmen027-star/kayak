import type { ImageSourcePropType } from 'react-native';

/**
 * Merkez fotoğrafları: Wikimedia Commons'tan, özgür lisanslı gerçek çekimler.
 * CC BY / BY-SA lisansları gereği fotoğrafçı, lisans ve kaynak sayfası uygulamada gösterilir.
 */
export interface ResortPhoto {
  source: ImageSourcePropType;
  author: string;
  license: string;
  page: string;
}

export const RESORT_PHOTOS: Record<string, ResortPhoto> = {
  uludag: { source: require('../../assets/resorts/uludag.jpg'), author: 'Cetintas555', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Uludag_ve_kayak.jpg' },
  palandoken: { source: require('../../assets/resorts/palandoken.jpg'), author: 'hüseyin yeşil', license: 'CC BY 3.0', page: 'https://commons.wikimedia.org/wiki/File:PALAND%C3%96KEN_KAYAK_MERKEZ%C4%B0_-_panoramio.jpg' },
  erciyes: { source: require('../../assets/resorts/erciyes.jpg'), author: 'Hmyr2021', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:KAYAK_ERC%C4%B0YES_.jpg' },
  kartalkaya: { source: require('../../assets/resorts/kartalkaya.jpg'), author: 'Ozge Utan', license: 'CC BY 2.0', page: 'https://commons.wikimedia.org/wiki/File:Kartalkaya.jpg' },
  sarikamis: { source: require('../../assets/resorts/sarikamis.jpg'), author: 'Teskilatorg', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Sar%C4%B1kam%C4%B1%C5%9Fkayakmerkezi.jpg' },
  davraz: { source: require('../../assets/resorts/davraz.jpg'), author: 'Жемчужина у моря', license: 'CC0', page: 'https://commons.wikimedia.org/wiki/File:Davraz_2024_(2).jpg' },
  ilgaz: { source: require('../../assets/resorts/ilgaz.jpg'), author: 'Vikiçizer', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Ilgaz_48.JPG' },
};

export function photoCredit(p: ResortPhoto): string {
  return `Foto: ${p.author} · ${p.license} · Wikimedia Commons`;
}
