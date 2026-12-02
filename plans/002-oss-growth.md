# 002: Lebih banyak pengguna dan star untuk repo Xenkio

Ditulis 2 Desember 2026, di atas `02d8790` (`origin/master`). Status: fase 0 selesai, fase 1 sampai 3 menunggu.

## Kondisi sekarang

| Hal | Nilai |
|---|---|
| Star / fork | 3 / 0 |
| Rilis | v1.0.0, 28 November 2026 |
| Topik repo | 10 dari 20 slot |
| Discussions | mati |
| Social preview | gambar otomatis GitHub, bukan `og-image.jpg` |
| Link dari xenkio.com ke repo | ada di `master` (ikon navbar, tombol "Star on GitHub" di footer), tetapi hilang di branch `feat/redesign-a4` |
| Docker image | tidak ada (dibuat di fase 0) |

README sudah kuat: jujur soal tool yang memakai jaringan, cara menjalankan jelas, lisensi jelas.

## Pembanding

Star dicek lewat GitHub API pada 2 Desember 2026.

| Repo | Star | Kesamaan dengan Xenkio |
|---|---:|---|
| Stirling-Tools/Stirling-PDF | 97.884 | Tool PDF, self-host lewat Docker |
| CorentinTh/it-tools | 41.410 | Tool developer, statis, self-host lewat Docker |
| alam00000/bentopdf | 16.583 | Tool PDF di browser, privasi sebagai pesan utama |
| iib0011/omni-tools | 10.835 | Kumpulan tool campuran, self-host lewat Docker |

Pola yang sama di keempatnya: satu perintah `docker run`, pesan satu kalimat yang tajam, screenshot di README, dan pertumbuhan lewat komunitas self-host (r/selfhosted, awesome-selfhosted, newsletter selfh.st). BentoPDF membuktikan pesan "PDF tool yang tidak mengunggah file" sudah ada peminatnya.

## Kenapa star masih sedikit

1. **Corong rawan bocor.** `master` sudah menautkan repo dari navbar dan footer, tetapi branch `feat/redesign-a4` menghapus keduanya. Sebelum redesign di-merge, pertahankan ikon GitHub di navbar dan tombol "Star on GitHub" di footer. Star datang dari orang yang melihat repo.
2. **Tidak ada jalur self-host.** Penonton yang paling rajin memberi star untuk proyek seperti ini (pengguna self-host) tidak punya cara mudah memakainya.
3. **Belum di-launch** (asumsi, koreksi kalau sudah). Repo tanpa launch hampir tidak pernah ditemukan orang.
4. **130 tool susah dijual dalam satu kalimat.** Setiap kanal perlu satu sudut yang tajam, bukan daftar fitur.
5. **README belum punya bukti visual.** Belum ada GIF yang menunjukkan file benar-benar tidak diunggah.

## Fase 0: perubahan di repo (selesai, di branch ini)

- Link "Self-host it" di kolom Xenkio pada footer.
- `Dockerfile` (build statis sekali, nginx untuk amd64 dan arm64), `docker/nginx.conf` (header dan redirect sama dengan `public/_headers` dan `public/_redirects`), `.dockerignore`.
- `.github/workflows/docker.yml`: menerbitkan `ghcr.io/irham3/xenkio`. `release.yml` menjalankannya setiap release-please membuat rilis, karena tag yang dibuat dengan `GITHUB_TOKEN` tidak memicu workflow lain.
- README: badge star dan Docker, baris link cepat, paragraf posisi, bagian "Self-host it", link good first issue, ajakan star.

## Fase 1: persiapan launch (minggu 1)

Semua langkah ini mengubah repo publik, jadi dijalankan pemilik.

1. Merge branch ini, lalu merge PR rilis dari release-please. Workflow Docker akan jalan untuk tag barunya. Tag `v1.0.0` tidak bisa dipakai karena belum berisi `Dockerfile`, jadi image pertama terbit bersama rilis berikutnya. Buka Packages di GitHub dan pastikan paket `xenkio` publik. Uji di mesin bersih:
   `docker run -d -p 8080:80 ghcr.io/irham3/xenkio:latest`
2. Lengkapi topik (maksimal 20):
   `gh repo edit irham3/xenkio --add-topic self-hosted,docker,pdf,webassembly,ffmpeg,offline-first,privacy-first,ilovepdf-alternative,smallpdf-alternative,no-signup`
3. Social preview: Settings → General → Social preview, unggah `public/og-image.jpg` (1200×630, sudah pas).
4. Nyalakan Discussions: `gh repo edit irham3/xenkio --enable-discussions`. Kategori Ideas untuk usulan tool, Q&A untuk self-host.
5. Buat 5 sampai 10 issue berlabel `good first issue` dan `help wanted`. Calon: tool kecil dari daftar permintaan, perbaikan teks, terjemahan, test untuk parser yang ada.
6. Rekam GIF 15 detik untuk README: tarik dua PDF ke Merge PDF, unduh hasilnya, dengan tab Network DevTools terbuka dan kosong. Ini bukti paling kuat untuk klaim "tidak diunggah". Taruh di bawah judul README, gantikan `og-image.jpg`.
7. Pasang link repo di profil GitHub (pin repo) dan bio media sosial.

## Fase 2: launch (minggu 2)

Satu kanal per hari supaya bisa membalas semua komentar. Balas dalam satu jam pertama. Baca aturan terbaru tiap komunitas sebelum posting.

| Hari | Kanal | Sudut |
|---|---|---|
| Selasa sampai Kamis, 08.00 sampai 10.00 waktu New York | Show HN | Cara kerjanya: FFmpeg, Pyodide, model AI, semua di tab |
| Hari berikutnya | r/selfhosted | Satu perintah Docker, statis, tanpa database |
| Sabtu | r/webdev (Showoff Saturday) | Arsitektur static export dengan 130 tool |
| Hari lain | r/InternetIsBeautiful, r/opensource | Alternatif iLovePDF dan Smallpdf yang tidak mengunggah |
| Setelah ada 50+ star | Product Hunt | Privasi dan tanpa akun |
| Sepanjang minggu | Komunitas dev Indonesia (X, grup Facebook dan Telegram, dev.to) | Buatan lokal, open source |

Direktori dan daftar (sekali kirim, trafik jangka panjang):

- AlternativeTo: daftarkan sebagai alternatif iLovePDF, Smallpdf, TinyWow dan it-tools.
- OpenAlternative dan newsletter selfh.st.
- awesome-selfhosted: syaratnya rilis pertama berumur lebih dari 4 bulan, jadi kirim mulai **28 Maret 2027**.
- Daftar awesome lain yang cocok (privasi, PWA, Next.js). Cek aturan dan keaktifan tiap repo dulu.

## Fase 3: menjaga laju (berjalan)

- Setiap tool baru keluar sebagai GitHub Release dengan catatan singkat, lalu satu posting pendek. Watcher repo mendapat notifikasi.
- Tulisan teknis di dev.to atau blog: "Menjalankan FFmpeg, Pyodide dan penghapus latar di browser". Tulisan seperti ini paling sering naik di HN dan Reddit, dan membawa star.
- Balas issue dan PR dalam 24 jam. Ucapkan terima kasih ke kontributor di catatan rilis.
- Pantau tiap minggu: star (Insights → Traffic → referring sites), unduhan image di GHCR, dan halaman yang paling banyak dibuka di Cloudflare Web Analytics.

Target, bukan prediksi: 100 star setelah launch pertama, 500 dalam tiga bulan.

## Draf posting (bahasa Inggris)

### Show HN

Title: `Show HN: Xenkio – 130 file and developer tools that run entirely in your browser`

> I built Xenkio because every "merge PDF" or "remove background" site wanted my file on their server and an account after the third use.
>
> It is a static Next.js export with 130 tools: PDF (pdf-lib, pdf.js), images, video (ffmpeg.wasm), PDF to Word (Pyodide), OCR (Tesseract), background removal (transformers.js), plus the usual developer tools. There is no backend. The few tools that need the network, such as DNS lookup, say so on the page, and the README lists every one of them.
>
> You can use it at xenkio.com or run it yourself with one Docker command. AGPL-3.0.
>
> I would like feedback on which tools break on your files, and which tools you would add.

### r/selfhosted

Title: `Xenkio: 130 PDF, image, video and dev tools in one static container (no database, no backend)`

> Xenkio is a self-hostable collection of 130 tools: merge, split and sign PDFs, compress images and video, remove backgrounds, format JSON, generate passwords and more. Everything runs in the browser, so the container is just nginx serving static files. No database, no accounts, about the footprint of a static site.
>
> `docker run -d -p 8080:80 ghcr.io/irham3/xenkio:latest`
>
> amd64 and arm64 images. AGPL-3.0. Repo: github.com/irham3/xenkio
>
> Feedback and tool requests welcome.

### r/webdev Showoff Saturday

Title: `I built 130 browser-only tools on one Next.js static export, including FFmpeg and Python via WebAssembly`

> Short write-up of what worked: static export, one feature folder per tool, heavy engines (ffmpeg.wasm, Pyodide, transformers.js) loaded only on the tool that needs them, and a service worker for offline use. Live: xenkio.com. Code: github.com/irham3/xenkio.

### Product Hunt

Tagline: `130 free file and dev tools that never upload your files`
