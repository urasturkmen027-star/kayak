# KarRota ⛷️🏔️

Türkçe kayak uygulaması (React Native + Expo SDK 58, Expo Router). Alttaki sekme çubuğunda 6 bölüm:
**Harita · Takip · Pistler · Hava · Grup · Öğren**.

## Çalıştırma

```bash
npm install
npx expo start          # Expo Go ile QR kodu tara (gerçek OSM pist haritası, yerel arka uç)
```

Arka plan konum, ana ekran widget'ı ve Mapbox arazi haritası yerel modül gerektirir; bunlar için geliştirme derlemesi alın:

```bash
npx expo run:android    # veya: npx expo run:ios / npx eas-cli@latest build --profile development
```

Diğer komutlar: `npm test` (rota, saat, hava puanı, takip ve rozet mantığı testleri), `npm run typecheck`.

## Yapılandırma (.env)

`.env.example` dosyasını `.env` olarak kopyalayın. Hepsi isteğe bağlıdır; boş bırakılırsa uygulama **yerel modda** çalışır (veriler yalnızca bu cihazda; grup, ortak bildirim ve sıralama için Firebase gerekir). Firebase'i ücretsiz kurmak için: **[FIREBASE_KURULUM.md](FIREBASE_KURULUM.md)**.

| Değişken | Ne işe yarar |
|---|---|
| `EXPO_PUBLIC_FIREBASE_*` | Firebase Auth (e-posta, Google) + Firestore (grup, canlı konum, durum bildirimleri, sıralama). Kurallar: `firestore.rules` |
| `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` | Google ile giriş (expo-auth-session) |
| `EXPO_PUBLIC_MAPBOX_TOKEN` | Geliştirme derlemesinde Mapbox arazi haritası ve çevrimdışı karo paketleri |
| `EXPO_PUBLIC_STATUS_API_URL` | Gerçek pist/lift/mekân durumu (biçim: `src/services/dataSource.ts`) |

Hava durumu [Open-Meteo](https://open-meteo.com) ile anahtarsız çalışır.

## Özellikler

- **Harita**: zorluk renkli pistler, liftler, istasyon ve zirveler; kapalılar gri ve üstü çizili; pist/lift/mekân detayları; 10 mekân türü filtresi ve “Sadece açık olanlar”; restoranlarda açık/kapalı/yakında kapanıyor, saatler, ₺ seviyesi, menü, fotoğraf, puan, yorum, yoğunluk; seviye ve zorluk sınırına göre rota (kapalılar hariç), süre/mesafe/iniş/lift ve yol üstü yemek yerleri; kendi rotanı çiz, kaydet, gruba paylaş; mavi nokta konum; en yakın restoran/tuvalet/lift; çevrimdışı indirme.
- **Takip**: arka planda GPS kaydı, canlı hız/mesafe/maks hız/iniş/irtifa kaybı/süre, iniş-lift otomatik algılama ve pist eşleştirme, gün özeti (inişler mavi, liftler gri), paylaşılabilir görsel, geçmiş, haftalık/sezonluk toplam, arkadaş sıralaması. Merkezde değilken “Demo kayıt” ile denenebilir.
- **Pistler**: 7 merkez (Uludağ, Palandöken, Erciyes, Kartalkaya, Sarıkamış, Davraz, Ilgaz), favori merkez öne çıkar; merkez sayfasında hava özeti, kar, pist/lift durumu, kuyruk, açık restoran; tek dokunuşla durum bildirimi (3 saatten eskiler soluk).
- **Hava**: zirve/etek ayrı, anlık değerler, 24 saatlik ve 7 günlük tahmin, kar saatleri vurgulu, 10 üzerinden kayak günü puanı ve yorum, rüzgâr/sis/tipi/soğuk/çığ/UV uyarıları ve bildirimleri, gün doğumu/batımı, pist kapanışına kalan süre, ne giymeliyim, sabah taze kar bildirimi (>10 cm), iOS ana ekran widget'ı.
- **Grup**: 6 haneli kod, haritada canlı üyeler, hızlı mesajlar ve yazılı mesaj, buluşma noktası ve oraya rota, “Yardım lazım” acil bildirimi ve kırmızı işaret, konum paylaşımı ve pil tasarrufu.
- **Öğren**: Başlangıç/Orta/İleri, 11 ders (video alanı, adımlar, sık hatalar, Tamamladım), 16 rozet (derslerden ve takipten); seviye rota önerilerini sınırlar.
- **Genel**: e-posta/Google girişi, profil (fotoğraf, isim, seviye, rozetler, kayıtlı rotalar), kar beyazı/buz mavisi tema, karanlık mod, eldivenle basılabilir büyük butonlar, %20 altı pil uyarısı.

## Proje yapısı

```
src/
  app/            Expo Router ekranları ((tabs)/harita, takip, pistler, hava, grup, ogren; giris, profil, merkez/[id], ders/[id], gun/[id])
  components/     Arayüz parçaları (ResortMap SVG pist haritası, MapboxResortMap, paneller, ui)
  data/           resorts.ts (merkez bilgileri) + osm/generated.ts (OpenStreetMap'ten üretilmiş pist, lift, mekân), lessons.ts (ders ve rozet)
  lib/            Saf mantık: hours (açık/kapalı), routing (Dijkstra), weather (Open-Meteo, puan, uyarı), tracking (iniş algılama), badges
  services/       backend (local | firebase), tracker (arka plan GPS), notifications, offlineMap, dataSource, widget
  state/          AppContext (profil, ayarlar, günler, rotalar), GroupContext (grup aboneliği, konum yayını)
  tasks/          Arka plan görevleri (konum, saatlik hava kontrolü)
  widgets/        iOS ana ekran widget düzeni
tests/            node:test birim testleri
```

> **Gerçek veri:** Pist, lift ve mekânlar OpenStreetMap'ten (© OpenStreetMap katkıcıları, ODbL), rakımlar AWS Terrain Tiles'tan alınır. Güncellemek için `npm run osm:import` (bkz. `scripts/osm-import.mjs`).
> OSM'de olmayan bilgiler uydurulmaz: menü, fiyat, puan, yorum ve fotoğraf yoktur; mekân saatleri yalnızca OSM'de girilmişse gösterilir.
> Kuyruk ve kar kalınlığı yalnızca canlı kaynaktan gelir (kullanıcı bildirimi, `EXPO_PUBLIC_STATUS_API_URL`, Open-Meteo). Lift saatleri genel sezon saatleridir (09:00–16:30) ve uygulamada böyle belirtilir.

## Fotoğraflar ve canlı kaynaklar

- Merkez fotoğrafları Wikimedia Commons'tan, özgür lisanslı (CC BY / CC BY-SA / CC0). Fotoğrafçı ve lisans her fotoğrafın üzerinde yazar; ayrıntı `src/data/photos.ts`.
- Hava, sıcaklık ve kar kalınlığı: Open-Meteo, ekran açıkken 10 dakikada bir ve uygulamaya dönüldüğünde yenilenir.
- Açık pist/lift ve ölçülen kar: kayakmerkezleri.com.tr'nin ücretsiz resmî rozeti (logo ve bağlantısıyla birlikte, kurallarına uygun). Ilgaz için rozet yok.
- uludaginfo.com gibi sitelerin içeriği kopyalanmaz (kullanım şartları izin vermiyor); bunun yerine webcam, lift, skipass ve haber sayfalarına doğrudan bağlantı verilir.
