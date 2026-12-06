# Değişiklikler

## Remotion V2 görsel kalite, tempo, ses ve doğruluk

- Veri ve anahtar kelime görselleri (`number_card`, `compare_bars`, `word_card >= 160 px`, `ab_bubbles`, `steps`, `before_after`) ve `>= 44 px` tuval etiket lint'i eklendi.
- 4 yeni yerleşim ve 6 format arketipi, `reactor` karakter ölçeği (`1.5x`), `>= 36 px` V2 kanal rozeti ve `PALETTES_PER_CHANNEL=4` ile boş blok oranı `>= %25` azaltıldı.
- `<= 2.5 sn` görsel olay kuralı (`micro_events`, `0.25 sn` punch-in), `<= 3.0 sn` statik sınırı ve çift metinsiz `hook_mode=kinetic_text` (0–2.5 sn) eklendi.
- `audio-pacing.js` ile duraksamalar sıkıştırılıp (`<= 0.45 / <= 0.60 sn`) ses kuyruğu `0.5–0.8 sn` + son 100 ms `<= -40 dBFS` sabitlendi; altyazı kontrastı `>= 4.5:1` ve `hero_word` vurgulu oldu.
- `claims.json`, düşük-temperature critic (`overclaim`, `missing_caveat`, `causal_leap`, `unanswered_hook`, `hook_visual_match`), 11 yeni `qc.json` alanı ve senkron Stüdyo UI kontrolleri eklendi.

## Hutcherson reels

- Hikâye reels true_event şablonu bir bayrağın arkasında: özneli hook, tekrar yasağı, akıbet ve döngüsel soru.
- Kesim süreleri değişiyor; gece ışığı ve aynı araç kilitli. Şiddet, ceset ve yara gösterilmiyor.
- Konuşma bitince süren müzik yatağı artık 0.25 sn fade ile kapanıyor.
- Pollinations `nologo` resmi dokümanda kaldırılmış ve yok sayılıyor. Logosuz görsel yalnızca anahtarlı sağlayıcıda.
- Klasik sağlayıcıda filigran kalite kapısını geçirmiyor; video yayın klasörüne yazılmıyor.



## Roma lejyonu, son cümle

- Video sesten kısa kaldığında konuşma artık kesilmiyor; eksik görüntü son kareyle uzatılıyor.
- Shot'lar zaman sırasına diziliyor ve her sahne sıfırıncı saniyeden başlıyor.
- Cümle sonu duraklaması modelin kendi boşluğunun üstüne eklenmiyor.
- Senaryodaki kelime seslendirmede yoksa iş yayın klasörüne yazılmıyor.
- Sahte `0-2` zaman aralığı kaldırıldı. 45 saniyenin üstü kalite kapısında beklemeye alınıyor.

## Roma lejyonu vakası

- Konuşma artık shot sınırında kesilmez. Sahnelerin sesi tek iz olarak videoya bağlanır.
- Duraklama yalnızca cümle sonuna konur: nokta 0.48 sn, soru 0.52 sn, üç nokta 0.55 sn. Cümle ortasına 0.7 sn eklenmez.
- Kelime hizası anlatımla tutmazsa araya sessizlik konmaz.
- İlk cümleyle aynı hook yazısı ikinci kez basılmaz.
- Örnek Roma lejyonu anlatımı sayı, nedensellik, kanıt türü ve boş kapanış yüzünden reddedilir.

## Faz 0

- Belgesel bayrakları tek modülde toplandı.
- Bir mp4 için çözünürlük, fps, süre ve LUFS ölçümü eklendi.
- Ağ çağrısı yapmayan dry-run iskeleti eklendi.
- Ölçüm testleri eklendi.
- Mevcut bir çıktı `baseline.json` içine yazıldı: 1080×1920, 27.3 sn, −24.3 LUFS.

## Faz 1

- Her iş `jobs/YYYYMMDD_kanal_slug/` altında durur. Son mp4 yayın klasörüne de kopyalanır.
- ElevenLabs ve Pollinations sonuçları hash ile önbelleğe alınır. ElevenLabs üç kez dener.
- Pollinations `nologo=true` ve sabit seed kullanır. Logo sonradan silinmez.
- Altyazı sahneler birleştikten sonra tek ASS geçişinde basılır.
- Müzik seviyesi 0.07 kalır. Karışım iki geçişli loudnorm ile −14 LUFS hedefine çekilir.

## Faz 2

- Story bible, senaryo ve eleştirmen ayrı Gemini çağrılarıdır. `STORY_PIPELINE=v1` eski planı korur.
- Mekanizma boşsa, köşeli parantez varsa veya rüya çözümse senaryo geri çevrilir.
- Konu geçmişi son 200 başlığı tutar ve yakın tekrarı reddeder.
- Doğrulanmamış `is_fiction=false` kurguya çevrilir.
- Karşılaştırma `compare_v1_v2.md` dosyasındadır.

## Faz 3

- Beat başına üç görsel. Shot, söylenen kelimenin zamanına kilitlenir. Sekiz eşit kare 1–5 puanlanır. 3 altı shot bir kez yeniden üretilir.
- Hareket sırası zoom-in, zoom-out, pan sol, pan sağ.
- Altyazı güvenli alanda. Hesap adı gömülmez. İlk üç saniyede kısa hook satırı vardır.
- Varsayılan kadraj tam ekrandır. `DOC_LAYOUT=card` kart kadrajını açar.

## Faz 4

- `qc.json` çözünürlük, fps, süre, LUFS, tepe, siyah ve donuk kareyi kapı yapar. Geçmeyen iş yayın klasörüne kopyalanmaz.
- Günlük kuyruk iskeleti kanal başına iki konu yazar.
- Arayüz iş listesi, devam ve tek sahne yeniden üretimini gösterir.
- Belgesel ElevenLabs anahtarı sunucuda maskeli saklanır. Sonraki istek anahtarı taşımaz.
