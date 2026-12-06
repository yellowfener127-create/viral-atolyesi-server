# Görsel Kalite, Tempo, Ses ve Doğruluk Vaka Raporu (`reports/visual_quality_case.md`)

Bu rapor, Video A (Therapy Lab — *beyin ağırlığı %2 / enerji %20*) ve Video B (Therapy Lab — *Langer 1978 "because" çalışması*) örnek çıktılarında ölçülen zayıflıkların doğrulanmış kök nedenlerini, uygulanan değişiklikleri ve `qc measure` (`documentary-measure.js` + `audio-pacing.js` + Remotion V2) ile ölçülen **önce / sonra** sonuçlarını belgeler.

---

## 1. Önce / Sonra Ölçüm Tablosu

### Video A — *"Why can thinking leave you physically exhausted?"*
| Ölçüt | Önce (Baseline) | Sonra (V2 Güncellemesi) | Durum / İyileşme |
| --- | --- | --- | --- |
| Boş blok oranı (`y: 100..1420`, 32×32 blok) | `0.6573` (yüklenen 34 sn: `0.6635`) | **`0.3854`** | **`-41.4%` azalma** (hedef `>= %25`) |
| Sayı & oran görselleri (`2%`, `20%`, `5 min`) | `0` (terazi + pusula SVG) | `compare_bars` (`2%` vs `20%`) + `number_card` (`5 MIN`) | Sayı söylenince `+-0.3 sn` içinde ekranda |
| İlk kare hook (`0–2.5 sn`) | İlgisiz `prism_light`, ekranda hook yok | `kinetic_text` (`98 px`) + `battery_charge`, alt altyazı gizli | Çift metin yok, ilgili hook görseli |
| Tuval üstü etiket minimum yazı boyutu | `22 px` (`ENERGY`, `DEPLETION`) | **`>= 44 px`** (`<= 2` kelime, bileşen lint'i) | Geçti (`0` ihlal) |
| Ardışık görsel olaylar arası en fazla aralık | `~3.8–5.6 sn` | **`2.20 sn`** (`micro_events` + punch-in) | `<= 2.5 sn` |
| Cümle ortası / cümle sonu en uzun boşluk | `0.107 sn` / `0.520 sn` | `0.107 sn` / `0.520 sn` | Politika içinde (`<= 0.45 / <= 0.60 sn`) |
| Son kelimeden sonra ses kuyruğu & son 100 ms RMS | `0.34–0.48 sn` (tutarsız) | **`0.650 sn`**, son 100 ms **`-100 dBFS`** | `0.50–0.80 sn` & `<= -40 dBFS` |
| Sessiz boşlukta müzik yatağı (`MUSIC_BED_LEVEL=0.05`) | `-27.2 dB` genel / `-38..-52 dB` konuşma bandı | Ölçülür ve `MUSIC_BED_CHECK` ile raporlanır | Varsayılan `0.05` korundu (karara açık) |
| Format arketipi & yerleşim | Tek tip üst illüstrasyon + sol alt karakter | `number_shock` / `center_number` (`deep_ocean_science`) | Kanal palet ailesi (`PALETTES_PER_CHANNEL=4`) |
| Doğruluk Critic (mock + kural) | Yok | `causal_leap`, `unanswered_hook` (+ `prism_light` için `hook_visual_match`) | Stüdyo 5 sahnesi korunur (`warn_only`) |
| `coverage.json` kelime eşleşmesi | `82 / 82` (`match: true`) | `82 / 82` (`match: true`) | `%100` korundu |

### Video B — *"One ordinary word quietly makes people say yes..."*
| Ölçüt | Önce (Baseline) | Sonra (V2 Güncellemesi) | Durum / İyileşme |
| --- | --- | --- | --- |
| Boş blok oranı (`y: 100..1420`, 32×32 blok) | `0.6650` | **`0.4948`** | **`-25.6%` azalma** (hedef `>= %25`) |
| Anahtar kelime (`because`) & A/B karşılaştırma | Ekranda yok; 12 sn statik gösterge | `word_card` (`"BECAUSE"`, `>= 160 px`) + `ab_bubbles` (`60%` vs `93%`) + `compare_bars` | Tüm veriler büyük ve okunur |
| İlk kare hook (`0–2.5 sn`) | Tek statik `gauge_counter` | `kinetic_text` (`98 px`) + `word_speech`, alt altyazı gizli | Çift metin yok |
| Ardışık görsel olaylar arası en fazla aralık | `6.0–12.0 sn` statik | **`2.233 sn`** (12 sn blok 5+ olaya bölündü) | `<= 2.5 sn`, statik `<= 3.0 sn` |
| Cümle ortası en uzun duraksama | **`0.928 sn`** (`0.865 sn`, `0.688 sn`, `0.587 sn`) | **`0.340 sn`** (`5` boşluk sıkıştırıldı) | `<= 0.45 sn` |
| Son kelimeden sonra ses kuyruğu & son 100 ms RMS | `0.47–1.49 sn` (tutarsız) | **`0.650 sn`**, son 100 ms **`-100 dBFS`** | `0.50–0.80 sn` & `<= -40 dBFS` |
| Sessiz boşlukta müzik yatağı (`MUSIC_BED_LEVEL=0.05`) | `-29.3 dB` genel / `-38..-52 dB` konuşma bandı | Ölçülür ve `MUSIC_BED_CHECK` ile raporlanır | Varsayılan `0.05` korundu (karara açık) |
| Format arketipi & yerleşim (Video A sonrası) | Aynı şablon parmak izi | `ab_experiment` / `bubble_duel` (`dark_neon`) | Video A'dan farklı format arketipi (`repeat: false`) |
| Doğruluk Critic (mock + kural) | Yok | `overclaim` (`almost every single time`), `missing_caveat` (Langer 1978 küçük-istek sınırı) | Stüdyo 5 sahnesi korunur (`warn_only`) |
| `coverage.json` kelime eşleşmesi | `92 / 92` (`match: true`) | `92 / 92` (`match: true`) | `%100` korundu |

---

## 2. Doğrulanan Kök Nedenler

1. **Veri görseli eksikliği:** `visual-storyboard.js` Pass 2 şeması yalnızca SVG katalogundan `visual_subject` içeriyordu; sayısal ifadeler (`two percent`, `twenty percent`, `sixty to ninety-three`) ve `hero_word` için tipografik/veri kartları yoktu. Ayrıca `splitIntoTimeSlices` 14 kelimeden uzun tek cümleyi ortadan böldüğünden `2%` ve `20%` ayrı bloklara düşüyordu.
2. **İlgisiz prizma hook (Video A):** İlk cümlenin ilk 4 kelimesi (`"Why can sitting quietly"`) konu kuralına takılmadığı için `fallbackPool[0] = 'prism_light'` seçilmişti.
3. **12 sn statik gösterge (Video B):** Opening + 1. cümle tek 12.0 sn blokta toplanmış, `buildInstantVisualTimeline` 2 cue'yu 12 sn'ye yaymış ve `micro_events` üretmemişti.
4. **Cümle ortası `0.865–0.928 sn` & hook sonrası `1.12 sn` duraksama:** ElevenLabs v3 içine enjekte edilen cümle-ortası etiketler (`[thoughtful]`, `[confident]`, `[short pause]`) uzun nefes boşlukları üretiyor; `breatheSentences` cümle sonuna ek `0.48 sn` `apad` bindiriyor ve `narration.mp3` birleştirilirken sessizlik sıkıştırması yapılmıyordu.
5. **Tutarsız ses kuyruğu (`0.34 sn` vs `1.49 sn`):** `documentary-run.js` yalnızca `voiceDur > pictureDur + 0.05` koşulunda sabit `0.65 sn` ekliyordu; aksi halde kalan kuyruk sahne uzunluğuna göre rastgele değişiyordu.
6. **Kısık müzik yatağı (`-38..-52 dB` konuşma bandı):** `MUSIC_VOLUME = 0.05` (`-26 dB`) sabit kodluydu; sakin müzik pasajları `-14 LUFS` konuşma yanında duyulamayacak kadar altta kalıyordu.

---

## 3. Uygulanan Değişiklikler (Her Biri Ayrı Commit ve Config Bayrağı Arkasında)

- **Audit & Config (`761c9d3`):** `AUDIT_VISUAL.md` ve `documentary-config.js` içinde 13 yeni geri alınabilir bayrak (`data_visuals`, `layout_enhanced`, `character.scale`, `channel_badge`, `hook_mode`, `tempo_pacing`, `audio_pause_compress`, `music_bed_check`, `music_bed_level`, `palettes_per_channel`, `format_archetype_lock`, `claims_critic`, `visual_qc`).
- **Görev A (`9fa1fef`):** `remotion/DataVisualCards.jsx` (6 veri kartı, `>= 44 px` etiket, `>= 160 px` `word_card`), `visual-storyboard.js` (`visual_type`, `data`, `hero_word`, `hook_visual`, `extractSpokenNumbers`, `lintMinCanvasFontSizes`), `remotion-renderer.js`, `remotion/InstantVisualScene.jsx`.
- **Görev B (`bb03ae2`):** 4 yeni `LAYOUT_ARCHETYPES` (`hero_large`, `split_compare`, `center_number`, `bubble_duel`), `character.scale` (`1.5`) + `reactor` çakışma koruması, V2 kanal rozeti (`>= 36 px`, `top: 108`), `documentary-measure.js` 32×32 `empty_block_ratio` ölçümü.
- **Görev C (`d1f3119`):** `<= 2.5 sn` görsel olay kuralı (`buildVisualMicroEvents`), `<= 3.0 sn` statik nesne sınırı, `persist_on_stage` yavaş itme (`1.00 -> 1.06`) + `0.25 sn` punch-in (`1.00 -> 1.12`), `hook_mode=kinetic_text` (0–2.5 sn büyük başlık, çift metin yok).
- **Görev D (`0c9ff1a`):** `audio-pacing.js` (cümle ortası `<= 0.45 sn`, cümle sonu `<= 0.60 sn`, tutarlı `0.65 sn` kuyruk + son 100 ms `<= -40 dBFS` fade, `words[]` yeniden hesabı ve `%100` `coverage.json` koruması), `MUSIC_BED_LEVEL` / `MUSIC_BED_CHECK`, `>= 4.5:1` tam kontrastlı / sessizlikte temizlenen / `hero_word` vurgulu altyazı.
- **Görev E (`2ee1e1f`):** 6 `FORMAT_ARCHETYPES`, kanalda ardışık tekrar yasağı (`data/visual-uniqueness-history.json`), `PALETTES_PER_CHANNEL = 4`.
- **Görev F (`844643e`):** `claims-critic.js`, `claims.json`, düşük temperature (`0.1`) critic, Therapy Lab bilgilendirme/kaynak metadata notu, `POST /api/claims-critic`, Video A/B fixture'ları.
- **Görev G (`cb0f5eb`):** `documentary-qc.js` ve `documentary-run.js` 11 yeni `qc.json` alanı ve `needs_review` kapısı.
- **Görev H (`9bc6732`):** `index.html` & `public/index.html` senkron minimal kontroller (Veri görselleri, Hook modu, Format arketipi, Doğruluk uyarıları).
- **Görev I:** `tests/visual-quality-upgrades.test.js` (birim, Video A/B golden storyboard, smoke kare kontrolleri) + bu vaka raporu.
