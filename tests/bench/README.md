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
