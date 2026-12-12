# Firebase kurulumu (ücretsiz Spark planı)

KarRota Firebase'de yalnızca **Authentication** (e-posta/şifre ve Google ile giriş) ve **Cloud Firestore**
(gruplar, canlı konum, mesajlar, durum bildirimleri, sıralama) kullanır. İkisi de ücretsiz **Spark**
planında vardır. Cloud Storage, Functions vb. kullanılmaz. Kredi kartı gerekmez.

> Projeyi senin Google hesabınla açman gerekiyor; bu adımları kimse senin yerine yapamaz.
> Yaklaşık 10 dakika sürer.

## 1. Proje oluştur

1. https://console.firebase.google.com adresine Google hesabınla gir.
2. **Proje oluştur** → ad: `karrota` (ya da istediğin bir ad).
3. Google Analytics sorulursa **kapalı** bırakabilirsin (uygulama kullanmıyor).
4. Proje açıldığında sol altta plan **Spark (ücretsiz)** yazmalı. **Blaze'e yükseltme**; gerek yok.

## 2. Giriş yöntemlerini aç

1. Sol menü: **Build → Authentication → Başlayın**.
2. **Sign-in method** sekmesi:
   - **E-posta/Şifre** → Etkinleştir → Kaydet.
   - **Google** → Etkinleştir → proje destek e-postasını seç → Kaydet.
     Kaydettikten sonra aynı ekranda **Web SDK yapılandırması** altındaki **Web istemci kimliği**ni
     (…apps.googleusercontent.com) kopyala; 5. adımda lazım.

## 3. Firestore veritabanını oluştur

1. Sol menü: **Build → Firestore Database → Veritabanı oluştur**.
2. Konum: Türkiye'ye yakın olsun diye **europe-west** bölgelerinden birini seç
   (konum sonradan değiştirilemez).
3. **Üretim modunda başlat**.
4. **Kurallar (Rules)** sekmesine bu depodaki `firestore.rules` dosyasının tamamını yapıştır → **Yayınla**.
5. **Dizinler (Indexes)** sekmesi → **Birleşik dizin oluştur**:
   - Koleksiyon kimliği: `items`, kapsam: Koleksiyon
   - Alanlar: `kind` Artan, `createdAtMs` Artan → Oluştur.

   (Bilgisayarında komut satırı kullanıyorsan 4–5. adımlar yerine:
   `npx firebase-tools login`, sonra `npx firebase-tools use --add` ile projeyi seç ve
   `npm run firebase:deploy` çalıştır. Kurallar ve dizin `firebase.json` üzerinden yüklenir.)

## 4. Web uygulamasını kaydet ve ayarları al

1. Sol üstte ⚙️ → **Proje ayarları** → **Uygulamalarınız** → **Web (`</>`)** simgesi.
2. Takma ad: `karrota-app` → **Uygulamayı kaydet** (Firebase Hosting'i işaretleme).
3. Çıkan `firebaseConfig` değerlerini kopyala.

> Expo uygulaması Firebase'in JavaScript SDK'sını kullandığı için iOS ve Android'de de bu
> "Web" yapılandırması kullanılır; ayrıca iOS/Android uygulaması eklemen gerekmez.

## 5. `.env` dosyasını doldur

Proje klasöründe `.env.example` dosyasını `.env` adıyla kopyala ve değerleri yaz:

```
EXPO_PUBLIC_FIREBASE_API_KEY=...            # apiKey
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...        # authDomain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...         # projectId
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...     # storageBucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...# messagingSenderId
EXPO_PUBLIC_FIREBASE_APP_ID=...             # appId
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...        # 2. adımdaki Web istemci kimliği
```

`.env` dosyası `.gitignore`'da; GitHub'a gönderilmez. Firebase'in web `apiKey` değeri gizli bir
şifre değildir (her uygulamada görünür), verileri `firestore.rules` korur.

Google ile girişi telefonda kullanmak için iOS ve Android istemci kimlikleri de gerekir:
Google Cloud Console → aynı proje → **API'ler ve Hizmetler → Kimlik bilgileri → OAuth istemci kimliği
oluştur** → iOS (paket kimliği `com.karrota.app`) ve Android (paket adı `com.karrota.app` + imza SHA-1).
Bunları `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` ve `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` olarak ekle.
E-posta/şifre ile giriş bunlar olmadan da çalışır.

## 6. Çalıştır

```
npx expo start
```

Profil ekranının altında **Veri modu: Firebase** yazıyorsa bağlantı tamamdır. Grup kodu ile
başka telefonlar aynı gruba katılabilir; durum bildirimleri ve sıralama herkes arasında paylaşılır.

EAS ile bulutta derlerken `.env` derlemeye gönderilmez: aynı değerleri expo.dev'de projenin
**Environment variables** sayfasına ekle.

## Ücretsiz plan sınırları

Spark planında Firestore için günlük yaklaşık **50.000 okuma** ve **20.000 yazma** hakkı vardır
(güncel değerler: https://firebase.google.com/pricing). Uygulama buna göre ayarlandı:

- Canlı konum **30 saniyede bir** paylaşılır (pil tasarrufu açıkken 60 sn).
- 5 kişilik bir grup 7 saat kayarsa günde yaklaşık 4.200 yazma ve 21.000 okuma yapar.
- Sınır aşılırsa o gün için istekler reddedilir, ertesi gün sıfırlanır; ücret çıkmaz.
