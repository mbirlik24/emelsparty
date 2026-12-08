# Emel's Christmas Party — Online Yılbaşı & Noel Hediye Çekilişi

Arkadaşlarınla kolayca paylaşabileceğin, geri sayımlı ve **tamamen gizli** yılbaşı/Noel hediye çekilişi (Secret Santa) web uygulaması.

## Özellikler

- **Süre Bitene Kadar Sadece İsimler:** Geri sayım dolana kadar ekranda yalnızca çekilişe katılan arkadaşlarının isimleri görünür.
- **Herkes Yalnızca Kendi Eşleşmesini Görür:** Katılan her kişi kendine 4–6 haneli gizli bir PIN belirler. Süre dolduğunda sunucu kimsenin kendine çıkmayacağı şekilde adil çekilişi otomatik yapar ve herkes **sadece kendi hediye alacağı kişiyi** mühürlü yılbaşı zarfından açarak görür.
- **İsteğe Bağlı Hediye İpucu:** Katılımcılar isterlerse kısa bir hediye ipucu bırakabilir; bu ipucu listede görünmez, sadece çekiliş bitince onlara hediye alacak kişinin zarfında açılır.
- **Şifreli Yönetici (Host) Paneli:** Sayfa altındaki **Yönetici Paneli** butonundan (veya `/#admin` adresinden):
  - Parti başlığı, mesaj, tarih, mekan ve bütçe bilgilerini düzenleyebilir,
  - Geri sayım tarih ve saatini ayarlayabilir,
  - İstersen herkes katıldığında çekilişi erken başlatabilir veya sıfırlayabilir,
  - Hatalı isimleri silebilir veya PIN'ini unutan bir arkadaşın için yeni PIN oluşturabilirsin.
  - Gizlilik için eşleşmeler yönetici panelinde de gösterilmez; böylece yönetici de sürprizi bozulmadan çekilişe katılabilir.

---

## Vercel Üzerinde Online Yayınlama (Ücretsiz)

1. **Vercel'e Bağla:**
   - [vercel.com](https://vercel.com) hesabına GitHub ile giriş yap.
   - **Add New… → Project** seçeneğinden `mbirlik24/emelsparty` reposunu seç ve **Deploy** butonuna bas.

2. **Ücretsiz Veritabanı (Upstash Redis) Bağla:**
   - Vercel proje sayfasında üst menüden **Storage** sekmesine gir.
   - **Create Database → Upstash Redis** seç (ücretsiz Hobby planı yeterlidir) ve bu projeye bağla.
   - Vercel, `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` ortam değişkenlerini otomatik ekler.

3. **Yönetici Şifresini Belirle:**
   - **Settings → Environment Variables** bölümüne gir.
   - `ADMIN_PASSWORD` anahtarıyla kendi belirlediğin yönetici şifresini ekle (eklenmezse varsayılan şifre `emel2026` olur).
   - **Deployments** sekmesinden son dağıtımı **Redeploy** et.

4. **Arkadaşlarına Gönder:**
   - Sitenin linkini aç, **Yönetici Paneli**'nden geri sayım saatini ayarla ve **WhatsApp'ta Paylaş** veya **Davet Linkini Kopyala** ile arkadaşlarına gönder!

---

## Yerel Bilgisayarda Çalıştırma

Node.js 20+ kuruluysa hiçbir ekstra paket kurmadan hemen çalıştırabilirsin:

```bash
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini aç. Yerel çalıştırmada veriler `data/party-state.json` dosyasında saklanır.
