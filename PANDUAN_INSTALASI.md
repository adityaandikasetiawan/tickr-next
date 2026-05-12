# 🚀 Panduan Instalasi TICKR Next.js (Untuk Pemula)

Panduan ini ditulis untuk Anda yang **belum pernah coding sama sekali**. Total waktu: **~15 menit**.

---

## 📥 STEP 1: Install Node.js (5 menit, sekali saja)

### Windows:
1. Buka https://nodejs.org/
2. Klik tombol **hijau besar** (LTS version, "Recommended for most users")
3. Buka file `.msi` yang terdownload, klik **Next** terus
4. Restart komputer (recommended)

### Mac:
1. Buka https://nodejs.org/
2. Download file `.pkg` versi LTS
3. Buka file, ikuti instalasi

### Cek instalasi:
- Windows: Tekan tombol Windows, ketik `cmd`, Enter
- Mac: Cmd+Space, ketik `terminal`, Enter

Di jendela tersebut, ketik:
```
node --version
```
Harus muncul **v20.x.x atau lebih baru**. ✅

---

## 📂 STEP 2: Siapkan Project (1 menit)

1. Extract file `tickr-next.zip`
2. Letakkan folder `tickr-next` di lokasi mudah:
   - Windows: `C:\tickr-next`
   - Mac: `~/tickr-next`

⚠️ **Hindari**:
- Folder dengan spasi
- Folder OneDrive/Dropbox
- Karakter khusus dalam path

---

## 💻 STEP 3: Buka Terminal di Folder (1 menit)

### Cara Cepat (Windows):
1. Buka File Explorer, masuk ke `tickr-next`
2. Klik di address bar, hapus, ketik `cmd`, Enter
3. Command Prompt terbuka di folder tersebut ✅

### Cara Manual:
```
cd C:\tickr-next
```

---

## 📦 STEP 4: Install Dependencies (3-5 menit, sekali saja)

```
npm install
```

Tunggu sampai selesai. Akan terdownload ~250 MB di folder `node_modules`.

**Warning kuning** = OK, abaikan.
**Error merah** = lihat troubleshooting bawah.

✅ Selesai jika muncul `added XXX packages in Xs`.

---

## 🔑 STEP 5: (Opsional) Setup API Keys

**Skip step ini jika Anda mau cepat — Yahoo Finance otomatis aktif tanpa key.**

Jika ingin pakai Finnhub & Alpha Vantage sebagai fallback:

### 5a. Daftar API Keys (gratis)

**Finnhub** (60 req/menit):
1. Buka https://finnhub.io/register
2. Sign up dengan email
3. Setelah login, di dashboard ada **API Key** (auto-copy)

**Alpha Vantage** (25 req/hari):
1. Buka https://www.alphavantage.co/support/#api-key
2. Isi form (Email, Description, Organization), klik GET FREE API KEY
3. Key langsung muncul di halaman

### 5b. Buat file `.env.local`

Di folder `tickr-next`:
1. Copy file `.env.example` jadi `.env.local`
2. Edit `.env.local` dengan Notepad / TextEdit
3. Isi:
```
FINNHUB_KEY=PASTE_KEY_FINNHUB_DI_SINI
ALPHA_VANTAGE_KEY=PASTE_KEY_ALPHAVANTAGE_DI_SINI
```
4. Save

---

## ▶️ STEP 6: Jalankan Aplikasi

### Mode Development (paling mudah):
```
npm run dev
```

Akan muncul:
```
▲ Next.js 14.2.13
- Local:        http://localhost:3000
- Ready in 2.3s
```

🎉 **Server jalan!** Buka browser: **http://localhost:3000**

### Mode Production (lebih cepat, untuk pemakaian harian):
```
npm run build
npm start
```

Build pertama kali ~1-2 menit, setelah itu start cepat.

---

## ⏹ Cara Stop Server

Di terminal, tekan **Ctrl + C** (Windows) atau **Cmd + C** (Mac).

---

## 🔄 Menjalankan Lagi Lain Hari

Buka terminal di folder, ketik:
```
npm run dev
```

(Tidak perlu `npm install` lagi.)

---

## ✅ Tes API Bekerja

Setelah server jalan, di browser coba:
- http://localhost:3000 → Aplikasi
- http://localhost:3000/api/health → Status providers (JSON)
- http://localhost:3000/api/quote/BBCA → Data BBCA (JSON)
- http://localhost:3000/api/quote/AAPL → Data Apple

---

## 🚢 Deploy ke Internet (Gratis)

Setelah aplikasi jalan di lokal, deploy supaya bisa diakses dari mana saja:

### Vercel (Termudah untuk Next.js)
1. Sign up di https://vercel.com (login dengan GitHub)
2. Push project ke GitHub (atau drag-drop folder via Vercel CLI)
3. Import project → Deploy
4. **Tambah Environment Variables** di Settings:
   - `FINNHUB_KEY`
   - `ALPHA_VANTAGE_KEY`
   - `PROVIDER_PRIORITY=finnhub,alphavantage,yahoo` (penting di cloud)
5. Re-deploy

URL yang didapat: `https://tickr-xxxx.vercel.app`

### Mengapa `PROVIDER_PRIORITY` perlu diubah di cloud?
Yahoo Finance free sering block IP datacenter (Vercel/Render). Dengan urutan `finnhub` dulu, akan pakai key Anda lebih dulu.

---

## ❓ Troubleshooting

### "node is not recognized"
→ Restart komputer setelah install Node.js, atau install ulang.

### "npm install" gagal / lama
→ Cek koneksi internet. Coba `npm install --verbose` untuk melihat detail.
→ Atau pakai mirror: `npm install --registry=https://registry.npmmirror.com`

### "EADDRINUSE: port 3000 already in use"
→ Port 3000 dipakai aplikasi lain. Jalankan dengan port lain:
```
npx next dev -p 3001
```

### Data tidak muncul / "Semua provider gagal"
1. Cek koneksi internet
2. Buka http://localhost:3000/api/health untuk lihat provider mana aktif
3. Jika Yahoo error, daftar Finnhub (gratis, instant) dan isi `FINNHUB_KEY`

### Build error "Module not found"
→ `npm install` belum berhasil. Hapus `node_modules` dan `package-lock.json`, lalu `npm install` ulang.

### Saham IDX (BBCA) tidak ketemu
→ Coba dengan suffix langsung: `BBCA.JK`. Backend sudah otomatis nambahin untuk daftar IDX umum.

### TypeScript error saat dev
→ Biasanya tidak fatal. Restart `npm run dev`.

---

## 🆙 Kustomisasi

### Tambah saham IDX di screener:
Edit `components/panels/Screener.tsx`, cari array `IDX_TICKERS`, tambahkan ticker.

### Ubah cache duration:
Edit `.env.local`:
```
CACHE_TTL_QUOTE=120         # 2 menit
CACHE_TTL_HISTORICAL=600    # 10 menit
CACHE_TTL_FUNDAMENTAL=7200  # 2 jam
```

### Ubah urutan provider:
```
PROVIDER_PRIORITY=finnhub,yahoo,alphavantage
```

### Ubah port:
Edit `package.json` script `dev`:
```
"dev": "next dev -p 4000"
```

---

## 📞 Bantuan

Stuck di salah satu step? Screenshot pesan error dan kembali ke chat. Saya bantu debug. 🚀

**Selamat trading & DYOR!** 📈
