# Performans ölçüm düzeneği (SENTETİK)

Çevrimdışı Chrome'da, `tests/unified-browser-host.cjs` fixture host'u ve `polish-visual-host.cjs`'nin gerçek React/ReactDOM + SDK denetimleriyle çalışır. **Gerçek Hermes Desktop ölçümü değildir**: Desktop'un kendi CSS'i, React thread'i, sanallaştırması ve Electron yok. Sayılar yalnız aynı düzenekte önce/sonra karşılaştırması içindir.

Gerekenler (yalnız okunur): `~/.hermes/hermes-agent/apps/desktop` altındaki `@playwright/test`, `esbuild`, React ve `/Applications/Google Chrome.app`. Ağ, kurulum, Electron yok.

## Çalıştırma

```sh
node tests/bench/run.cjs <etiket> [senaryo süzgeci] [--tekrar N] [--out <klasör>]
node tests/bench/compare.cjs <önce.json> <sonra.json> [--gurultu <gurultu.json>] [--gurultu-yaz <gurultu.json>]
node tests/bench/lib.cjs        # istatistik ve içerik üretimi için kısa öz-sınama
```

- Süzgeç senaryo adına uyan bir düzenli ifadedir (ör. `'stream|theme'`). `--tekrar` ölçülen tekrar sayısıdır (varsayılan 7); bunlara ek 1 ısınma tekrarı koşulur ve ayrı sütunda gösterilir. Tam koşu yaklaşık 12-15 dk sürer.
- Çıktı: `<out>/<etiket>.json` (her tekrarın ham değerleri + özet) ve `<out>/ozet.md`. `--out` verilmezse sistemin geçici klasörü.
- Gürültü tabanı: aynı sürümü iki kez ölç, `compare.cjs a.json b.json --gurultu-yaz gurultu.json`. Sonraki döngülerde `--gurultu gurultu.json` ver: `|fark|` bu eşikten büyükse "eşiğin üstünde" yazılır. Eşik metrik başına iki koşu medyanı arasındaki mutlak fark ile bir CV genişliğinin (iki koşunun büyük CV'si × medyan) büyüğüdür; tek çiftten çıktığı için yük değişirse yeniden ölç. Dosya verilmezse eşik yalnız CV genişliğidir.

## Kapalı / açık

- **kapalı**: eklenti hiç içe aktarılmaz; host tek başına. Aradaki fark eklentinin maliyetidir.
- **açık**: fixture'ın `kayitlar:[]` tohumu silinir, böylece register ilk kurulum yolunu izler ve Calm görünümünü uygular; ölçüm görünüm uygulandıktan sonra başlar. Okuma özellikleri (gezinme, odak vb.) varsayılan olarak kapalıdır.
- Fixture'ın `requestTheme`'i `undefined` döndürür; eklenti bunu ret sayıp 40 × 250 ms yeniden dener. Düzenek onu Desktop SDK'sındaki gibi `true/false` döndüren bir sarmalayıcıyla değiştirir (fixture dosyası değişmez).

## Sayılar ne demek

Hepsi ms, düşük olan iyidir. Her tekrar temiz sayfa, 1440×900, aynı içerik (1000 mesaj: 500 kullanıcı, 500 asistan; 250 kod bloğu, bunların 125'i JSON; 100 tablo; dizinden üretilir, rastgelelik yok).

- **total** (adım): değişiklikten, ondan sonraki karenin çizilip bitmesine kadar (stil, yerleşim, ResizeObserver dahil). Kareye bağlı olduğu için ~16,7 ms altına inmez; küçük işlerde `cb` ve `busy_ms`'e bakın.
- **cb** (eklenti geri çağrı süresi): eklentiden önce ve sonra kurulan iki MutationObserver ile aynı karedeki iki rAF arasındaki süre. Gözlemciler oluşturulma sırasıyla çalıştığı için aradaki süre eklentinin MO ve rAF geri çağrılarıdır. Seçimde: eklentiden önce ve sonra eklenen iki `selectionchange` dinleyicisi arası.
- **busy_ms / script_ms**: CDP `Performance.getMetrics` TaskDuration / ScriptDuration farkı; senaryo süresince ana iş parçacığının toplam meşguliyeti (host + eklenti + düzenek).
- **longtasks**: 50 ms'den uzun görev sayısı (PerformanceObserver).
- **panel**: `qa.settingsPage()` çağrısından etkin `.rt-panel` görünüp iki rAF geçene kadar (eski 27-perf.txt yöntemi); `reopen` aynı sayfada sohbete geçip yeniden açma.
- **toggle**: 30 kez register → 2 rAF → dispose. Medyanlar 2.-30. döngüden (1. döngü ilk kurulumdur). Her dispose sonrası zorunlu GC (`HeapProfiler.collectGarbage`) + `Runtime.getHeapUsage`; `heap_slope_kb_per_cycle` doğrusal eğim.
- **cleanup** (problu): her dispose sonrası, ilk register'dan önceki duruma göre fark: `<style>`, `data-rt-*/data-rm-*/data-cs-*` öznitelik, `rt-` sınıf, `--rt-` satır içi değişken, `document.fonts`, etkin MO/RO, document/window dinleyicisi, bekleyen setTimeout/setInterval/rAF. Hepsi 0 olmalı; `live_while_on` aynı sayımın eklenti açıkken değeridir (probun çalıştığının kanıtı).
- **idle**: uzun sohbet açık, 5 s hiçbir şey değişmezken ve 120 fare hareketinde (hover) CDP süresi; **idle-count** (problu) aynı sürede tetiklenen geri çağrıları türüne göre sayar.
- **bundle**: `import('/plugin.js')` ve `register` senkron süresi (boş belge, gömülü Fira Code çözme dahil). Bayt ve gzip -9 bayt JSON `meta` içinde.

Süre senaryoları probsuz koşar; prob (MO, RO, addEventListener, setTimeout, setInterval, rAF sarmalayıcısı) yalnız `cleanup` ve `idle-count`'ta, sayfa betiklerinden önce kurulur.

## Sınırlar

- Desktop'un Tailwind CSS'i yüklenmez; yerleşim ve stil maliyeti gerçek uygulamadan düşüktür. Sohbet işaretlemesi Hermes slotlarına (code-card, aui-md-table, user bubble) yakın bir taklittir.
- Akış gerçek React yeniden çizimi değildir: metin düğümü eklenir ya da `textContent` değiştirilir; her adım bir karedir.
- `cb`, ikinci bir MO turunda planlanan rAF'ı kaçırabilir (o iş `total` ve `busy_ms`'de kalır). ResizeObserver geri çağrıları `cb`'ye değil `total`'a girer.
- Prob `{once:true}` ve AbortSignal ile kaldırılan dinleyicileri izlemez (paket bugün ikisini de kullanmıyor).
- Makine yükü sonuçları oynatır; loadavg JSON'a ve özete yazılır. Gürültü tabanı tek bir çiftten çıkar.

## V6.21 eşleştirilmiş akış karşılaştırması

Kaynak kökünde güncel `desktop/plugin.js` dosyasını doğruladıktan sonra çalıştırın.

```sh
node scripts/build.mjs --check
node tests/v621-compare.cjs 3 80 1000,5000,10000 > /tmp/readmorph-akis.jsonl
```

Karşılaştırma V6.20 paketini `ae4fe63` kaydından alır ve SHA-256 değerini denetler. Her iki sürümü ısıtır, her boyutta çalışma sırasını dönüşümlü değiştirir. Ölçüm sırasında başka stres testi çalıştırmayın. Akış metin, kod, JSON ve tablo için eşit sayıda adım içerir. Akış sonrasındaki 300 ms bekleme, DOM ve görünüm kontrolü sürenin dışındadır.

`taskMs` Chrome ana iş parçacığı toplam görev süresidir. `scriptMs` bunun içindeki JavaScript süresidir. `endMiB` zorunlu çöp toplama sonrasındaki JS heap değeridir. Her çiftte sohbetin HTML özeti, örnek düğümlerin konumları, boyutları ve stil değerleri karşılaştırılır. Aynı ölçüm, canlı uygulamadaki toplam CPU ve RAM tüketimini vermez.

## V6.23 · donma kontrolleri

Adayı derledikten sonra her komutu ayrı çalıştırın. Karşılaştırma için yerel Git geçmişinde 8a4cf87 gerekir.

```sh
node tests/bench/activity623.cjs 1000 5000 10000
node tests/bench/scroll623.cjs --reverse
node tests/v621-compare.cjs 1 80 1000,5000,10000 --v623
```

- İlk komut asistan yanıtında Markdown dışındaki durum metnini 24 kez günceller. task ve js ana iş parçacığı CPU süresini ms olarak verir. long, 50 ms üstü görev sayısıdır.
- İkinci komut her boyutta üç konuma atlar, 60 kare kaydırır ve altı konumda düğmelerin ekranda tıklanabildiğini ölçer. settledMs bekleme süresini de içerir. heapMiB yalnız JavaScript belleğidir. nodes, çöp toplandıktan sonra DevTools’un saydığı DOM düğümleridir.
- Son komut normal metin, kod, JSON ve tablo akışını kontrol eder. --v623 ile düğme grupları ayrı sınandığından yalnız bu gruplar iki HTML özetinden çıkarılır. Geometri, metin, görünüm ve kapatma sonrası kalıntı kontrolleri sürer.
- Bu testler mesajları aynı anda DOM’a ekler. Hermes geçmişi gruplar ve görünmeyen turları kısmen erteler. Sonuçlar gerçek oturumun gecikme ölçümü değildir.

## V6.24 · kaydırma

İki komutu sırayla çalıştırın. V6.22 ve V6.23 için yerel geçmişte 8a4cf87 ve baf9a7d gerekir.

```sh
node tests/bench/scroll623.cjs --v623 10000 5000 1000
node tests/bench/scroll623.cjs --v623 --reverse 1000 5000 10000
```

busyMs, kaydırma ve bekleme aralıklarında tarayıcının ana iş parçacığında harcanan işlemci süresidir. p95Ms yalnızca 60 kaydırma karesinin aralıklarından hesaplanır. layoutMs ve scriptMs ayrı tanı ölçüleridir. Her sürümde başa, ortaya ve sona atlama ile devamındaki kaydırmalardan sonra altı kez düğmelerin tıklanabilirliği denetlenir.

## V6.25 · uzun yanıt akışı

```sh
node tests/v621-compare.cjs 3 120 1000 --v625
```

V6.24 (42f86ca) ile güncel derlemeyi karşılaştırır. 1.000 mesajdan sonra 100 kod kartı ve 40 tablo içeren bir yanıt eklenir. İlk çizim ve 600 ms bekleme ölçümün dışında kalır. Mevcut yanıta 30 metin, 30 kod, 30 JSON ve 30 tablo güncellemesi eklenir. İlk ısınma ölçümleri hariç üç çiftin medyanı kullanılır. Sıra her çiftte tersine döner.

taskMs ana iş parçacığının toplam işlemci süresidir. scriptMs JavaScript’e ayrılan bölümdür. Callback ölçümleri her aşamada 30 adım boyunca gözlenen geri çağrı aralıklarının toplamıdır. Son HTML, örnek öğelerin geometrisi, yazı tipi, renkler ve eklenti kapatıldıktan sonra kalan işaretler ayrıca kontrol edilir.

Ayrı sayfalar arasındaki değişkenliği incelemek için `node tests/bench/paired625.cjs` kullanın. Aynı Chrome sayfasında, her sürümü tekrar kaydederek ve her ölçüm sonunda kaldırarak dört çift çalıştırır. Son yanıtın HTML özeti, sayfa hataları ve kaldırma sonrası kalıntılar denetlenir. Bu test ayrı sayfa karşılaştırmasındaki geometri denetiminin yerini almaz.

## V6.26 · tek komutla toplu kontrol

`node tests/bench/batch.cjs` önce derlemeyi doğrular. Ardından durum metni her adımda değişen ve sabit kalan iki uzun yanıt senaryosunu ayrı çalıştırır. Her senaryoda V6.24 ile güncel derleme aynı Chrome sayfasında dört kez karşılaştırılır. Süre ölçümleri bittiğinde tüm Node testleri başlar. Komut, ham kayıtları ve test çıktısını ilk satırda yazdığı geçici dizinde tutar. Kurulum yapmaz. Çalıştırmak için V6.24 commit’i ve yukarıdaki Chrome bağımlılıkları gerekir.

Mevcut mixed.jsonl ve plain.jsonl dosyalarının derlemeyle eşleşmesini kontrol etmek ve medyanları hesaplamak için `node tests/bench/batch.cjs --summary <dizin>` kullanın. Bu seçenek yeniden test başlatmaz.
