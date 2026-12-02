# Yalıtılmış QA

**Kaynak ZIP'i, yalnız Node.js:** Kaynak kökünden `node tests/alpha-electron.cjs --check-fixture` komutu arşivdeki `tests/fixtures/contrast-reference-srgb.csv` dosyasını okur ve on sRGB vektörünü doğrular. Git geçmişi, Docker, Desktop veya üst dizinde bir QA klasörü gerekmez. Bu komut UI kabulü değildir.

**Tam 1.1.2 kabulü, macOS:** `bash tests/kabul.sh` için iki taban Git nesnesini içeren bir klon, Node.js, Docker ve `tests/kontrol.sh` içindeki özete sahip yerel imaj gerekir. `QA_DESKTOP` değişkenini Hermes kaynak ağacındaki hazır `apps/desktop` derlemesine (Electron ve Playwright dahil), `QA_PYTHON` değişkenini o derlemeyle uyumlu yerel backend Python yürütücüsüne ayarlayın. Düz ZIP, bu iki yol tanımlansa bile tarihsel kabulü çalıştıramaz; test eski baytları arşivdeki yeni dosyalarla ikame etmez.

`kabul.sh` önce ağsız konteynerde paket ve CLI doğrulamasını, sonra iki Electron testini çalıştırır. `node tests/electron.cjs` tek başına tarihçe kullanmayan Desktop regresyonudur; `node tests/alpha-electron.cjs --prepare` ise sabit 1.1.1 Git nesnesini ve aynı yerel Desktop önkoşullarını gerektiren taban provasıdır. Alpha koşusunda 1.1.2 restart'ı ile 1.1.1'e opak yedekten dönüş ayrı sınanır.

Koşucu, yazılabilir geçici alanda (`TMPDIR` ile seçilebilir) her seferinde benzersiz ve özel bir dizin oluşturur. Kabul PNG'leri `PNG directory:` satırındaki `screenshots/` altındadır; yalnız PNG'leri alın. İzole HOME, Electron userData, yedekler ve makineye özel yollar dağıtılmaz. Electron testi macOS'un `sandbox-exec` ve `lsof` araçlarını kullanır; model yanıtı yalnız loopback üzerinden gelir.

Birleşik kaynak kökünden, ağsız ve yerel Docker imajıyla:

```sh
bash tests/kontrol.sh
```

`lifecycle.py` ve `preference.py` ana makinede çalıştırılmaz. `/candidate` salt okunur kaynak bağlamasıdır; `/tmp/qa-home` ve `/opt/data` konteyner içindedir. HOME, Git kaynağı ve iki yeni profil geçicidir. Başarısız önkoşul veya davranış sıfır olmayan çıkıştır. CLI onayını/taramasını otomatik geçmez.

Tam CLI turunun yerel Git kaynağı 1.1.0 (`2096f45cc9f69b94bf39f8d94a66131268a67b83`), 1.1.1 (`4c9bcf24cadb9543113268e56eb6df21056db3c8`) ve çalışma ağacındaki 1.1.2 paketinden oluşur. Test iki profilin birini günceller, kaldırır ve sabit 1.1.1'e döndürür. Gerçek CLI sonucunu kurulu Git SHA, manifest, etkinlik ve tercih API'siyle doğrular. JS bildirimleri bir SDK test çiftiyle Türkçe ve İngilizce yürütülür. B metni ve backend baytları tabana göre doğrulanır; tarihsel istek matrisi yeniden koşulmaz.

`candidate.py`, 1.1.1 Desktop JS özetini ayrıca sabitler. Tarihsel denetimde **yalnız 1.1.0 Git blobunun** belirtilen satırlarında ve sayıda görünen adları ve lisans başlığını tersine çevirir; sonucu `58bb968cb4a75dc42196360b1f8445f4790c6269` tabanının Desktop JS SHA-256 değeriyle karşılaştırır. İki ayrı geçici üretimde dosya listesi ve baytlar kaynakla karşılaştırılır. Tam GPLv3, geçmiş MIT ve 12 dış bildirim ayrı özetlerle korunur. Bu, gerçek Desktop'ta piksel veya ekran eşliği testi değildir. Profil başına kısa yanıt tercihi ölçülür; Electron localStorage, kişisel görsel kayıtlar, canlı güncelleme, harici katalog ve yayın denenmez. Eski 32 gerçek Desktop vakası ve PNG kanıtları özel kabul arşivinde kaldı; bu komut onları geçmiş saymaz.
