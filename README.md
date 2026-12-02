# İndirim Avcısı (v2)

Mobil tarayıcıda çalışan, Cloudflare Pages üzerinde yayınlanabilen örnek uygulama.

## Bu sürümde
- LC Waikiki, Trendyol, Hepsiburada, Amazon, DeFacto, Mavi ve Avva hızlı takip listesi
- Instagram, X ve DonanımHaber için herkese açık web araması
- 3/7/14/30 günlük arama filtresi
- Olası kod ayıklama, kod kopyalama, kaynak bağlantısı, favoriler
- Tarayıcıda yerel takip listesi ve favori saklama
- SerpApi veya başka ücretli arama API'si kullanılmaz.

## Önemli sınırlar
- DuckDuckGo HTML araması ücretsiz bir web arayüzüdür; resmi/garantili API değildir. İstek sınırı, HTML değişikliği veya engelleme nedeniyle zaman zaman çalışmayabilir.
- `after:` tarih filtresi arama motorunun indeks tarihine dayanır; gönderinin gerçek yayın tarihini kesin olarak doğrulamaz.
- Instagram'ın bütün gönderileri aranamaz. Yalnızca arama motorlarınca indekslenmiş herkese açık içerikler bulunabilir.
- Kod çıkarımı yalnızca olası kodu işaretler. Kodların çalıştığı otomatik doğrulanmaz.
- Apify entegrasyonu bu sürümde etkin değildir. Apify ücretsiz kredisi $5/ay ile sınırlıdır ve Actor ücretleri değişir. Güvenli bir entegrasyon için seçilen Actor'ın giriş şeması ve kredi harcama limiti ayrıca yapılandırılmalıdır. Token'ı asla istemci tarafına koymayın.

## Cloudflare Pages'e yayınlama
1. ZIP'i açıp GitHub'da yeni bir depoya yükleyin.
2. Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git.
3. Framework preset: None; Build command boş; Build output directory `/`.
4. Deploy edin. `functions/api/search.js` Pages Function olarak çalışır.
5. Verilen `*.pages.dev` adresini telefonda açıp ana ekrana ekleyebilirsiniz.

Bu kod bir başlangıç sürümüdür; henüz sizin hesabınızda yayınlanmış bir web sitesi değildir.
