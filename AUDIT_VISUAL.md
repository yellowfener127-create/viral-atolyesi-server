# Görsel, Tempo, Ses ve Doğruluk Denetimi (`AUDIT_VISUAL.md`)

Bu doküman, Remotion V2 (`remotion_v2`) 11 aşamalı üretim boru hattında Video A ve Video B çıktılarından ölçülen tüm zayıflıkların kod düzeyindeki mevcut davranışını, doğrulanmış kök nedenlerini ve config bayrağı arkasında uygulanacak adım adım değişiklik planını belgeler.

> **Kapsam Kuralı:** Remotion V1 (`remotion`), Ken Burns (`kenburns`), Vektör Kart (`vector_card`), `enforceSafeV3Text` %100 kelime koruması ve `coverage.json` doğrulama kapısı **bozulmadan korunur**.

---

## 1. İncelenen Mevcut Boru Hattı ve Ölçülen Baseline

Örnek gerçek iş klasörleri incelenmiştir:
- **Video A:** `jobs/20261206_therapy_why-can-sitting-quietly-and-thinking-all-day-leave-you-feeli/` (`32.3–34.0 sn`, `-14.1 LUFS`, tepe `-2.9 dBFS`, `82/82` kelime coverage)
- **Video B:** `jobs/20261206_chaos_adding-one-simple-word-to-a-request-can-lift-yes-from-sixty-/` (`41.2 sn`, `-14.1 LUFS`, tepe `-2.7 dBFS`, `92/92` kelime coverage)

| Ölçüt | Video A (Baseline) | Video B (Baseline) | Hedef |
| --- | --- | --- | --- |
| Boş blok oranı (`y: 100..1420`, 32×32 blok) | `0.6573` (yüklenen 34 sn kopya: `0.6635`) | `0.6650` | Baseline'a göre `>= %25` azalma (`<= 0.49`) |
| En uzun statik nesne süresi | `~5.6–7.6 sn` (blok başına 2–3 ikon) | `12.01 sn` (`blk 0` tek `gauge_counter`) / `6.9–7.9 sn` | `<= 3.0 sn` (ardışık olay `<= 2.5 sn`) |
| Cümle ortası en uzun duraksama | `0.480 sn` | `0.865–0.928 sn` (ve hook sonrası `1.12 sn`) | Cümle ortası `<= 0.45 sn`, cümle sonu `0.35–0.60 sn` |
| Son kelimeden sonra ses kuyruğu | `0.34–0.55 sn` | `0.53–1.49 sn` | Tutarlı `0.50–0.80 sn` + son 100 ms RMS `<= -40 dBFS` |
| Sessiz boşlukta müzik yatağı seviyesi | `-27.2 dB` genel / `-38..-52 dB` konuşma bandı (`MUSIC_VOLUME=0.05`) | `-29.3 dB` genel / `-38..-52 dB` konuşma bandı | Ölçülür, `MUSIC_BED_CHECK` ile raporlanır (`MUSIC_BED_LEVEL` config) |
| Tuval üstü etiket minimum yazı boyutu | `22 px` (`callout_text`, `InstantVisualScene.jsx:495`) | `22 px` (`callout_text`) | `>= 44 px` ve en fazla 2 kelime |
| Sayı/veri görselleri (`2% vs 20%`, `60% -> 93%`, `because`) | `0` (`scale_balance` + `prism_light` SVG) | `0` (`gauge_counter` + `comparison_bars` etiketsiz) | Her sayı/yüzde/karşılaştırma `+-0.3 sn` içinde veri kartında |
| Kanal etiketi (`● THERAPY LAB`) | `22 px`, `top: 44px` (`StoryboardVideo.jsx:1377,1418`) | `22 px`, `top: 44px` | `>= 36 px` ve üst platform arayüzünden güvenli uzaklıkta |

---

## 2. Her Bulgunun Kök Nedeni (Kod Referanslı)

### A. Veri ve Anahtar Kelime Görsellerinin Eksikliği
1. **`visual-storyboard.js` (`BLOCK_DETAIL_SCHEMA` satır 280–299):** `instant_visuals[]` şemasında yalnızca 40+ SVG katalogundan `visual_subject` bulunuyor; `visual_type` (`number_card`, `compare_bars`, `word_card`, `ab_bubbles`, `steps`, `before_after`) ve yapılandırılmış `data` alanı yok.
2. **Sayı/karşılaştırma körlüğü:** `inferInstantSubject()` (`visual-storyboard.js:692–739`) sayısal ifadeleri (`two percent`, `twenty percent`, `sixty to ninety-three`) sıradan `gauge_counter` veya `scale_balance` ikonuna indirgiyor.
3. **Hero word eksikliği:** Pass 1 şemasında (`BEAT_MAP_SCHEMA` satır 152–198) `hero_word` ve `hook_visual` alanları yok; örneğin Video B'nin çekirdek kelimesi olan `because` hiçbir sahnede büyük tipografik kart (`>= 160 px`) olarak üretilmiyor.
4. **Okunaksız mikro etiketler:** `remotion/InstantVisualScene.jsx:495` `callout_text` rozetlerini `fontSize: 22` ile basıyor (`ENERGY`, `DEPLETION`, `PERCENT` vb.) ve bileşen seviyesinde minimum font denetimi (`>= 44 px`) yok.

### B. Ekran Kullanımı, Boş Sağ Yarı ve Üstte Ağır Yerleşim
1. **`remotion/InstantVisualScene.jsx:37–50`:** `SPATIAL_ZONE_RECTS` görselleri üst-orta alana (`y: 8..765`) yığarken, `CHARACTER_GUIDE_BOUNDS` karakteri `444×520` kutuda sol altta (`y: 785..1305`) bırakıyor; tekli/ikili sahnelerde sağ alt yarı (`x: 454..904, y: 785..1320`) tamamen boş kalıyor (`empty_block_ratio ≈ 0.66`).
2. **Arketip etkisizliği:** `art-director.js` 5 `LAYOUT_ARCHETYPES` döndürse de `InstantVisualScene.jsx:318` bunların sadece 2'sini karakteri sağa/sola almak için kullanıyor; `hero_large`, `split_compare`, `center_number`, `bubble_duel` gibi gerçekten ekranı dolduran yapısal yerleşimler yok.
3. **Kanal rozeti:** `remotion/StoryboardVideo.jsx:1364–1430` `CameraRecChannelBadge` metnini `fontSize: 22` ve `top: 44` konumunda basıyor; mobil Reels/Shorts üst arayüzüne yakın ve küçük kalıyor.

### C. Tempo, 12 Saniyelik Statik Sahne ve İlgisiz Hook
1. **12 sn statik gösterge (Video B):** `jobs/.../visual_storyboard_aligned.json` incelendiğinde `blk 0` süresi `12.006 sn` (opening + 1. cümle birleşmiş) ve yalnızca 2 `instant_visuals` öğesi içeriyor (`gauge_counter`, `comparison_bars`). `remotion-renderer.js:405–552` `buildInstantVisualTimeline()` ardışık olaylar arası `<= 2.5 sn` kuralını zorlamıyor ve `micro_events` / yavaş kamera itmesi (`1.00 -> 1.06`) / kilit kelime punch-in (`1.00 -> 1.12, 0.25 sn`) üretmiyor.
2. **İlgisiz prizma (Video A):** `blk 0` cümlesinin ilk 4 kelimesi (`"Why can sitting quietly"`) hiçbir kural eşleşmesine girmediğinden `inferInstantSubject()` `fallbackPool[0] = 'prism_light'` değerine düşmüş.
3. **Hook kinetik yazısı yok:** 0–2.5 sn aralığında ilk cümleyi görsel alanda büyük kinetik başlık (`>= 96 px`) olarak gösteren ve çift metin oluşmaması için alt altyazıyı gizleyen `hook_mode=kinetic_text` mekanizması yok.

### D. Ses Duraksamaları, Kuyruk Tutarsızlığı, Müzik Yatağı ve Altyazı Kontrastı
1. **Cümle ortası `0.54–0.93 sn` duraksamalar (Video B):** `jobs/.../voice_tempo_plan.json` ve `audio/scene_*.json` kayıtları kök nedeni kesinleştirdi:
   - `voice-tempo-plan.js` cümle ortasına `[thoughtful]`, `[confident]`, `[emphatic]`, `[slowly]`, `[short pause]` etiketleri yerleştiriyor (`hears [thoughtful] because` → **0.865 sn**, `short [confident] because [short pause]` → **0.928 sn**).
   - `documentary-factory.js:1639–1682` `breatheSentences()` her cümle sonuna koşulsuz `0.48–0.55 sn` `apad` ekliyor; ElevenLabs v3'ün kendi doğal cümle sonu boşluğuyla birleşince hook sonrası `1.12 sn` duraksama oluşuyor.
   - `documentary-run.js:943–946` `narration.mp3` birleştirirken uzun sessizlikleri sıkıştırmıyor ve `words[]` zaman damgalarını buna göre güncellemiyor.
2. **Tutarsız ses kuyruğu (`0.34 sn` vs `1.49 sn`):** `documentary-run.js:1013–1029` yalnızca `voiceDur > pictureDur + 0.05` ise `0.65 sn` ekliyor; aksi durumda son kelimeden kalan doğal boşluk rastgele (`0.34–1.49 sn`) kalıyor ve `afade` her zaman son 100 ms RMS `<= -40 dBFS` olacak şekilde kuyruk sonuna hizalanmıyor.
3. **Müzik yatağı:** `documentary-factory.js:516` `MUSIC_VOLUME = 0.05` (`-26 dB`) sabit kodlu; `assets/music/Anno Domini Beats - Schizo.mp3` sakin bölümlerinde konuşma bandında `-38..-52 dB` düzeyine düşüyor. Config (`MUSIC_BED_LEVEL`) ve QC denetimi (`MUSIC_BED_CHECK`) yok.
4. **Altyazı kontrastı ve sessizlik temizliği:** `remotion/StoryboardVideo.jsx:557` kelimeleri `opacity: 0.35 + 0.65 * wordPop` ile soluk başlatıyor; sessizliklerde (`>= 0.4 sn`) altyazıyı temizlemiyor; `hero_word` için özel büyük/farklı renk vurgusu ve `<= 2 satır` sıkı koruma yok.

### E. Yapı Çeşitliliği (Şablon Parmak İzi) ve Kanal Palet Tutarlılığı
- `art-director.js` kanal bazlı `FORMAT_ARCHETYPES` (`myth_vs_fact`, `ab_experiment`, `number_shock`, `three_steps`, `question_answer`, `before_after`) üretmiyor ve `data/visual-uniqueness-history.json` ardışık aynı format arketipini engellemiyor.
- 18 tema tüm kanallarda serbest döndüğünden kanal marka tutarlılığı zayıflıyor; `PALETTES_PER_CHANNEL` (varsayılan 4) kanal başına tanınabilir palet ailesini korurken çeşitliliği yapı ve format arketipine taşıyacak.

### F. Doğruluk, `claims.json` ve Critic Eksikliği
- `documentary-story.js` yalnızca eski Roma lejyonu sabit regex'lerini içeriyor; genel `claims.json` şeması (`{text, type, certainty, caveat}`), düşük temperature'lu critic (`overclaim`, `missing_caveat`, `causal_leap`, `unanswered_hook`, `hook_visual_match`), Therapy Lab bilgilendirme/kaynak notu ve Stüdyo 5-sahne koruma (yalnızca uyarı gösterme) akışı yok.
- Doğrulanan referans kaynaklar:
  - **Video B (Langer, Blank & Chanowitz, 1978, *JPSP*):** 5 sayfalık *küçük* istekte `%60 -> %93` (plasebo) / `%94` (gerçek gerekçe); ancak 20 sayfalık *büyük* istekte plasebo "because" `%24`'e düşer (gerekçesizle aynı). `"almost every single time"` ifadesi `overclaim` ve küçük-istek sınırı eksikliği `missing_caveat`'tir.
  - **Video A (Raichle & Gusnard, 2002, *PNAS*; Wiehler et al., 2022, *Current Biology*):** Beyin ağırlığın ~%2'si, dinlenim enerjisinin ~%20'sini tüketir; ancak yoğun düşünme toplam beyin enerji tüketimini çok az artırır. Zihinsel yorgunluk temel olarak lateral prefrontal kortekste glutamat birikimi ve bilişsel kontrol maliyetiyle ilişkilidir; `"%20 enerji tüketir → bu yüzden düşünmek fiziksel olarak yorar"` akışı `causal_leap` ve `unanswered_hook` içerir.

### G. `judgeQc` Görsel ve Ses Kalite Körlüğü
- `documentary-qc.js` ve `documentary-measure.js` şu alanları ölçmüyor/kapı yapmıyor: `static_interval_max`, `empty_block_ratio`, `numbers_on_screen_match`, `min_font_ok`, `caption_contrast_ok`, `hook_visible_by_2_5s`, `pause_max_ok`, `tail_ok`, `bed_present`, `format_archetype_repeat`, `claims_check`.

---

## 3. Config Bayrakları ve Uygulama Planı

Tüm yeni davranışlar `documentary-config.js` içinde varsayılan olarak **açık** (eski davranışa dönülebilir) config bayrakları arkasında kurulur:

| Bayrak / Config | Varsayılan | Açıklama |
| --- | --- | --- |
| `V2_DATA_VISUALS` (`data_visuals`) | `true` | Görev A: `visual_type` veri kartları, `hero_word`, min 44px etiket lint'i |
| `V2_LAYOUT_ENHANCED` (`layout_enhanced`) | `true` | Görev B: 4 yeni layout arketipi, `character.scale` (`1.5`), kanal rozeti (`>= 36px`) |
| `CHARACTER_SCALE` (`character.scale`) | `1.5` | Görev B: Karakter ölçek çarpanı + reactor çakışma koruması |
| `HOOK_MODE` (`hook_mode`) | `'kinetic_text'` | Görev C: `kinetic_text` (0–2.5 sn büyük başlık, altyazı gizli) veya `legacy` |
| `V2_TEMPO_PACING` (`tempo_pacing`) | `true` | Görev C: `<= 2.5 sn` olay aralığı, `<= 3.0 sn` statik sınır, `micro_events` + punch-in |
| `AUDIO_PAUSE_COMPRESS` (`audio_pause_compress`) | `true` | Görev D: Cümle ortası `<= 0.45 sn`, cümle sonu `0.35–0.60 sn`, tutarlı `0.5–0.8 sn` kuyruk + fade |
| `MUSIC_BED_CHECK` (`music_bed_check`) | `true` | Görev D: Boşlukta müzik yatağı seviyesi ölçümü ve QC uyarısı |
| `MUSIC_BED_LEVEL` (`music_bed_level`) | `0.05` | Görev D: Mevcut varsayılan korunur, config'e alınır (kullanıcıya sorulacak) |
| `PALETTES_PER_CHANNEL` (`palettes_per_channel`) | `4` | Görev E: Kanal başına 4 tanınabilir marka paleti + format arketipi çeşitliliği |
| `FORMAT_ARCHETYPE_LOCK` (`format_archetype_lock`) | `true` | Görev E: 6 format arketipi ve kanalda ardışık tekrar yasağı |
| `CLAIMS_CRITIC` (`claims_critic`) | `true` | Görev F: `claims.json`, düşük-temp critic, Therapy Lab bilgilendirme notu |
| `V2_VISUAL_QC` (`visual_qc`) | `true` | Görev G: `qc.json` 11 yeni alan + `needs_review` kapısı |

### Adım Adım Commit Sırası
1. **Audit (`AUDIT_VISUAL.md`)** — bu belge + config bayrak iskeleti (`documentary-config.js`)
2. **Görev A** — Veri ve anahtar kelime görselleri (`visual-storyboard.js`, `remotion/DataVisualCards.jsx`, `remotion-renderer.js`, `remotion/InstantVisualScene.jsx`, min 44px lint)
3. **Görev B** — Ekran kullanımı, 4 yeni `LAYOUT_ARCHETYPES`, karakter `reactor` + `1.5x` ölçek, büyütülmüş kanal rozeti (`>= 36px`), `empty_block_ratio` ölçümü
4. **Görev C** — Tempo, `<= 2.5 sn` görsel olay kuralı, `micro_events`, `<= 3.0 sn` statik sınır, `hook_mode=kinetic_text` (0–2.5 sn, çift metin yok), `hook_visual`
5. **Görev D** — Ses duraksama sıkıştırma + `words[]` yeniden hesabı (`coverage.json` korumalı), tutarlı `0.5–0.8 sn` kuyruk + son 100 ms `<= -40 dBFS` fade-out, `MUSIC_BED_CHECK` / `MUSIC_BED_LEVEL`, kontrast `>= 4.5:1` / sessizlikte temizlenen / `hero_word` vurgulu altyazı
6. **Görev E** — 6 `FORMAT_ARCHETYPES`, kanalda ardışık tekrar yasağı (`data/visual-uniqueness-history.json`), `PALETTES_PER_CHANNEL` (4)
7. **Görev F** — `claims.json`, düşük temperature'lu critic (`overclaim`, `missing_caveat`, `causal_leap`, `unanswered_hook`, `hook_visual_match`), Stüdyo 5-sahne uyarı-only modu, Therapy Lab bilgilendirme metadata notu, Video A & B regresyon fixture'ları
8. **Görev G** — `documentary-measure.js` + `documentary-qc.js` + `documentary-run.js` 11 yeni QC alanı ve `needs_review` kapısı
9. **Görev H** — Studio UI (`index.html` & `public/index.html` senkron) minimal anahtarlar: Veri görselleri, Hook modu, Format arketipi, Doğruluk uyarıları
10. **Görev I & Teslim** — Birim testleri, Video A & B golden storyboard testleri, Remotion still smoke testi (`0.5, 3, 12, 25 sn`), `qc measure` önce/sonra karşılaştırması, `reports/visual_quality_case.md`, `CHANGELOG.md` (5 satır).
