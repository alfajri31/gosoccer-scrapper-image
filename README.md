# Soccer Scrapper Image

Service Node.js dan TypeScript untuk sinkronisasi gambar data sepak bola.
Project ini menggunakan dokumen yang sudah dibuat oleh `soccer-scrapper`,
mengambil gambar dari setiap `sourceUrl`, lalu memperbarui MongoDB.

## Teknologi

- Node.js
- Express
- TypeScript
- MongoDB dan Mongoose
- Puppeteer

## Struktur

```text
soccer-scrapper-image/
├── src/
│   ├── controllers/
│   ├── db/
│   ├── interfaces/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   │   └── image-sync.service.ts
│   ├── app.ts
│   └── server.ts
├── .env.example
├── package.json
└── tsconfig.json
```

Flow aplikasi:

```text
Membaca environment variable
              ↓
Menghubungkan MongoDB
              ↓
Membuka Chromium
              ↓
Mengambil gambar dari sourceUrl
              ↓
Memperbarui imageUrl dan mobileImageUrl
              ↓
Menutup Chromium
              ↓
Menjalankan Express
```

Jika gambar tidak tersedia, kedua field gambar disimpan sebagai `null`.
`flagUrl` pada Country serta `logoUrl` pada League dan Team juga diperbarui.
File gambar tidak diunduh dan URL yang sama digunakan untuk desktop dan mobile.

## Instalasi

```bash
cd soccer-scrapper-image
npm install
```

## Environment

Salin nilai yang diperlukan dari `.env.example` ke `.env` dan sesuaikan
konfigurasi lokal.

```dotenv
PORT=3000
PUPPETEER_HEADLESS=true
```

## Menjalankan

```bash
npm run dev
```

Tanpa flag, seluruh target disinkronkan secara berurutan.

Memilih satu dokumen untuk sinkronisasi gambar:

```bash
npm run dev -- --sync=player
npm run dev -- --sync player
npm run dev -- --player
```

Target yang tersedia:

```text
country
league
cup
team
player
coach
stadium
referee
```

Nama plural juga diterima, misalnya `--sync=players`.

### Portrait Player

`syncPlayerImage()` mencari category Wikimedia Commons:

```text
Portrait photographs of {nama player}
```

File dengan nama `cropped`, `portrait`, atau `headshot` diprioritaskan. URL
gambar disimpan melalui Wikimedia `Special:Redirect` dengan lebar 500 piksel.
Gambar infobox biasa tidak digunakan untuk player agar foto seluruh badan atau
foto pertandingan tidak dianggap portrait.

Jika category portrait tidak tersedia, service menyimpan:

```text
/assets/default-player.png
```

Nilai tersebut dapat diganti untuk production:

```dotenv
DEFAULT_PLAYER_IMAGE_URL=/assets/default-player.png
```

Placeholder berada di `public/default-player.png`. Path relatif membuat
frontend dapat menggunakan origin API yang sesuai untuk setiap environment.

### Checkpoint dan Restart

Sebelum setiap dokumen diproses, service menulis `.sync-checkpoint.json`:

```json
{
  "collection": "players",
  "row": 125
}
```

Jika terminal atau Chromium berhenti, run berikutnya melanjutkan dari
collection dan row tersebut. Query MongoDB diurutkan berdasarkan `_id` agar
nomor row stabil. Row aktif diproses ulang supaya update yang belum selesai
tidak terlewat.

Mulai semua collection dari awal:

```bash
npm run dev -- --restart
```

Mulai player dari awal:

```bash
npm run dev -- --restart --player
```

Checkpoint otomatis dihapus setelah sinkronisasi selesai dan diabaikan Git.

Setiap collection mempunyai method sync sendiri:

```text
countries → syncCountryImage
leagues   → syncLeagueImage
cups      → syncCupImage
teams     → syncTeamImage
players   → syncPlayerImage
coaches   → syncCoachImage
stadiums  → syncStadiumImage
referees  → syncRefereeImage
```

Seluruh method menggunakan helper scraping internal yang sama agar aturan
pemilihan dan penyimpanan gambar tetap konsisten.

Log setiap dokumen:

```text
[image-sync] teams/Manchester City: image saved
[image-sync] teams: found=20, saved=18, missing=1, failed=1
```

Chromium ditutup setelah sinkronisasi selesai. `Ctrl+C` dan `SIGTERM` juga
menutup browser aktif sebelum proses berhenti.

## Debugging Cursor atau VS Code

Buka panel **Run and Debug**, lalu pilih:

- `Debug Scrapper Image` untuk menyinkronkan semua collection.
- `Debug Scrapper Image (Select Target)` untuk memilih satu collection melalui
  dropdown.

Breakpoint dapat dipasang langsung pada file TypeScript, termasuk pada method
seperti `syncPlayerImage()` atau `syncLeagueImage()`.

Health check tersedia melalui:

```text
GET http://localhost:3000/health
```

Response:

```json
{
  "status": "ok"
}
```

Controller dan route dapat diaktifkan setelah kontrak service sync selesai
ditentukan.
