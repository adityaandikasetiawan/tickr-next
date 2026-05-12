# 🚀 Panduan Deploy TICKR ke Hosting Gratis

Panduan ini super detail untuk pemula yang belum pernah deploy. Pilih salah satu opsi sesuai kebutuhan.

---

## 📊 Pilih Platform yang Sesuai

| Platform | Kelebihan | Kekurangan | Cocok untuk |
|---|---|---|---|
| **Vercel** | ⭐ Paling cocok untuk Next.js, deploy 1-klik, custom domain gratis, auto-HTTPS | Yahoo Finance kadang block IP datacenter | Pemakaian standar, dengan Finnhub/Alpha Vantage sebagai fallback |
| **Railway** | Yahoo Finance jalan normal, $5 credit gratis/bulan | Free tier limited (500 jam/bulan) | Yang butuh Yahoo Finance reliable |
| **Render** | Yahoo bisa jalan, gratis selamanya | Cold start lambat (~30 detik kalau idle) | Personal project, bukan production traffic |

**Rekomendasi**: 
- 🥇 **Vercel** + daftar API Finnhub gratis = paling reliable & cepat
- 🥈 **Railway** = paling simpel, tidak perlu API key tambahan

---

# 🌐 OPSI 1: Deploy ke VERCEL (Rekomendasi)

## Persyaratan
- ✅ Akun **GitHub** (gratis di https://github.com)
- ✅ Akun **Vercel** (gratis di https://vercel.com — login pakai GitHub)
- ✅ Code TICKR sudah ada (folder `tickr-next`)
- ⏱ Waktu: ~15 menit

## Step 1: Daftar GitHub (5 menit, sekali saja)

1. Buka https://github.com/signup
2. Isi email, password, username (pilih yang mudah diingat, misal `andi-trader`)
3. Verifikasi email yang dikirim
4. Pilih plan **Free** ($0/month)
5. Skip survey-nya

## Step 2: Install Git di Komputer (5 menit, sekali saja)

### Windows:
1. Download Git dari https://git-scm.com/download/win
2. Install dengan klik **Next** semua default
3. Buka **Command Prompt** (cmd), test: `git --version`
4. Set identitas (sekali saja):
   ```
   git config --global user.name "Nama Anda"
   git config --global user.email "email@anda.com"
   ```

### Mac:
1. Buka Terminal, ketik: `git --version`
2. Kalau belum ada, akan diminta install Xcode Command Line Tools (klik Install)
3. Set identitas: sama dengan Windows di atas

## Step 3: Upload Code ke GitHub

### Cara A: Pakai GitHub Desktop (PALING MUDAH untuk pemula)

1. Download **GitHub Desktop** dari https://desktop.github.com/
2. Install, lalu login pakai akun GitHub Anda
3. Klik **File → Add Local Repository**
4. Browse ke folder `tickr-next` Anda → klik **Add**
5. Ada warning "This directory does not appear to be a Git repository" → klik **create a repository**
6. Klik **Create Repository**
7. Klik tombol **Publish repository** di kanan atas
8. **Centang ☑️ Keep this code private** (penting biar API key aman)
9. Klik **Publish Repository**

✅ Code Anda sekarang di GitHub.

### Cara B: Pakai Command Line

Buka Terminal/Command Prompt di folder `tickr-next`:

```bash
# Init git repo
git init
git add .
git commit -m "Initial commit"

# Buat repo di GitHub website dulu (klik New Repository, nama: tickr-next, Private)
# Lalu copy URL repo, dan jalankan:
git remote add origin https://github.com/USERNAME/tickr-next.git
git branch -M main
git push -u origin main
```

> Ganti `USERNAME` dengan username GitHub Anda.

## Step 4: Daftar Vercel (2 menit)

1. Buka https://vercel.com/signup
2. Klik **Continue with GitHub** (login pakai GitHub)
3. Authorize Vercel untuk akses repo Anda
4. Pilih plan **Hobby (Free)**

## Step 5: Daftar API Keys Gratis (PENTING untuk Vercel)

Vercel host di datacenter, dan Yahoo Finance kadang block IP datacenter. Jadi **wajib daftar API alternatif** sebagai fallback:

### Finnhub (60 req/menit gratis):
1. Buka https://finnhub.io/register
2. Daftar pakai email
3. Verifikasi email
4. Login, copy **API Key** dari dashboard
5. Simpan di Notepad (akan dipakai nanti)

### Alpha Vantage (25 req/hari gratis, opsional):
1. Buka https://www.alphavantage.co/support/#api-key
2. Isi form (nama + email + organization)
3. API key langsung muncul di halaman
4. Copy & simpan

## Step 6: Deploy ke Vercel (3 menit)

1. Login ke https://vercel.com/dashboard
2. Klik **Add New → Project**
3. Pilih repo **tickr-next** Anda → klik **Import**
4. Di halaman config:
   - **Framework Preset**: Next.js (auto-detected ✅)
   - **Root Directory**: `./` (default)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `.next` (default)
5. **PENTING**: Expand **Environment Variables**, tambahkan:

   | Name | Value |
   |---|---|
   | `FINNHUB_KEY` | (paste API key Finnhub Anda) |
   | `ALPHA_VANTAGE_KEY` | (paste API key Alpha Vantage Anda) |
   | `PROVIDER_PRIORITY` | `finnhub,alphavantage,yahoo` |

   > Urutan ini penting: Finnhub jadi prioritas utama karena Yahoo bisa diblock.

6. Klik **Deploy**
7. Tunggu 2-3 menit (Vercel akan: install dependencies → build → deploy)
8. Selesai! Akan muncul URL seperti `https://tickr-next-xxxxx.vercel.app`

🎉 **Aplikasi Anda sudah online dan bisa diakses dari mana saja!**

## Step 7: Test Deployment

Buka URL Vercel Anda. Test endpoint:
- `https://tickr-next-xxxxx.vercel.app` → halaman utama
- `https://tickr-next-xxxxx.vercel.app/api/health` → cek status providers
- `https://tickr-next-xxxxx.vercel.app/api/quote/AAPL` → test US stock
- `https://tickr-next-xxxxx.vercel.app/api/quote/BBCA` → test IDX stock

Kalau response normal = sukses ✅

## Step 8: Custom Domain (Opsional)

Vercel otomatis kasih URL `*.vercel.app`. Kalau mau custom domain (misal `tickr.com`):
1. Beli domain di Namecheap/Niagahoster (~$10-15/tahun)
2. Di Vercel: **Settings → Domains → Add**
3. Ikuti instruksi DNS

## Update Code Setelah Deploy

Setiap kali Anda update code di GitHub, Vercel **auto-deploy ulang** dalam 2-3 menit. Cara update:

### Pakai GitHub Desktop:
1. Edit file di komputer
2. Buka GitHub Desktop → review changes → **Commit**
3. Klik **Push origin**
4. Vercel otomatis deploy

### Pakai Command Line:
```bash
git add .
git commit -m "Update fitur X"
git push
```

---

# 🚂 OPSI 2: Deploy ke RAILWAY

Railway lebih cocok kalau:
- Tidak mau ribet daftar Finnhub/Alpha Vantage
- Yahoo Finance harus jalan reliable
- Butuh persistent storage

## Persyaratan
- ✅ Akun **GitHub** (sama seperti Vercel)
- ✅ Code di GitHub (ikuti Step 1-3 di panduan Vercel di atas)
- ⏱ Waktu: ~10 menit

## Step 1: Daftar Railway

1. Buka https://railway.app/
2. Klik **Login → GitHub**
3. Authorize Railway
4. Pilih plan **Hobby ($5 credit gratis/bulan)** — cukup untuk personal use

## Step 2: Deploy Project

1. Klik **New Project**
2. Pilih **Deploy from GitHub repo**
3. Pilih repo `tickr-next`
4. Railway auto-detect Next.js, langsung mulai deploy
5. Tunggu ~3-5 menit

## Step 3: Setup Environment (Opsional)

Kalau mau pakai API keys sebagai fallback:
1. Klik project → **Variables**
2. Tambah: `FINNHUB_KEY`, `ALPHA_VANTAGE_KEY`, `PROVIDER_PRIORITY=yahoo,finnhub,alphavantage`

> Di Railway, urutan default `yahoo` di depan biasanya jalan (tidak diblock seperti Vercel)

## Step 4: Generate Domain

1. Di Settings → **Networking → Generate Domain**
2. Akan muncul URL `https://tickr-next-production.up.railway.app`

✅ **Aplikasi online!**

## Catatan Free Tier Railway

- $5 credit/bulan = ~500 jam runtime (cukup untuk personal use)
- Auto-sleep kalau idle 30 menit (bangun otomatis saat ada request)
- Setelah credit habis, harus upgrade atau aplikasi pause

---

# 🎨 OPSI 3: Deploy ke RENDER (Alternatif)

Render gratis selamanya tapi ada **cold start**. Cocok untuk personal project.

## Step 1: Daftar Render

1. Buka https://render.com
2. Sign up pakai GitHub

## Step 2: Buat Web Service

1. **New + → Web Service**
2. Connect repo `tickr-next`
3. Config:
   - **Name**: tickr-next
   - **Region**: Singapore (terdekat ke Indonesia)
   - **Branch**: main
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free
4. **Environment Variables**:
   - `NODE_VERSION` = `20`
   - `PROVIDER_PRIORITY` = `yahoo,finnhub,alphavantage`
   - (opsional) `FINNHUB_KEY`, `ALPHA_VANTAGE_KEY`
5. **Create Web Service**

## Step 3: Tunggu Build

Build pertama ~5-7 menit. Setelah selesai, dapat URL `https://tickr-next.onrender.com`.

## ⚠️ Catatan Free Tier Render

- **Cold start ~30 detik**: kalau aplikasi idle 15 menit, request pertama akan lambat
- **Workaround**: pakai service uptime monitor gratis (UptimeRobot) untuk ping aplikasi setiap 5 menit, supaya tidak pernah idle

---

# 🆘 Troubleshooting Umum

## Error: "Application error" / blank page

**Penyebab**: Build gagal atau env variable salah.
**Solusi**:
1. Vercel: cek **Deployments → klik deployment terakhir → View Function Logs**
2. Railway: cek tab **Deployments**
3. Render: cek tab **Logs**
4. Cari pesan error spesifik

## Error: "Failed to fetch" / data tidak muncul

**Penyebab**: Yahoo Finance block IP datacenter.
**Solusi**:
1. Daftar Finnhub & Alpha Vantage (panduan di Step 5 Vercel)
2. Di env variables, set:
   ```
   PROVIDER_PRIORITY=finnhub,alphavantage,yahoo
   FINNHUB_KEY=xxx
   ALPHA_VANTAGE_KEY=xxx
   ```
3. Redeploy

## Error: "Build failed" / TypeScript error

**Solusi**:
1. Test build di lokal dulu: `npm run build`
2. Kalau jalan di lokal tapi gagal di cloud, biasanya masalah Node version
3. Tambah file `.nvmrc` di root project dengan isi:
   ```
   20
   ```
4. Push lagi ke GitHub

## Aplikasi lambat banget

**Vercel**: Region default `iad1` (US East). Pindah ke Singapore:
- Settings → Functions → Default Region → `sin1` (Singapore)

**Render Free**: Cold start memang lambat. Solusi: upgrade ke paid ($7/bulan) atau pakai UptimeRobot.

## API key bocor / repo terlanjur public

**SEGERA**:
1. **Generate API key baru** di Finnhub/Alpha Vantage
2. Update env variable di hosting
3. Update repo jadi private (Settings → Danger Zone → Change visibility → Private)
4. **Jangan pernah commit file `.env`** (sudah di `.gitignore`)

---

# 📊 Perbandingan Pricing (Free Tier)

| Platform | Build Time | Bandwidth | Compute | Cold Start | Custom Domain |
|---|---|---|---|---|---|
| **Vercel** | 6000 menit/bulan | 100 GB/bulan | 100 GB-Hours | ❌ Tidak ada | ✅ Gratis |
| **Railway** | $5 credit/bulan (~500 jam) | Unlimited | Termasuk credit | ❌ Tidak ada | ✅ Gratis |
| **Render** | Unlimited | 100 GB/bulan | 750 jam/bulan | ⚠️ 30 detik kalau idle | ✅ Gratis |

---

# 🎯 Rekomendasi Final

## Untuk pemula (paling mudah):
**Vercel** + Finnhub API
- Pros: Setup paling cepat, deploy 1-klik, gratis selamanya, no cold start
- Cons: Harus daftar Finnhub (5 menit)

## Untuk minim setup:
**Railway**
- Pros: Yahoo jalan default, no perlu API tambahan
- Cons: Free credit terbatas $5/bulan

## Untuk eksperimen:
**Render**
- Pros: Gratis selamanya
- Cons: Cold start mengganggu

---

# 🔐 Best Practices Keamanan

1. **Selalu private repo** kalau ada API key
2. **Jangan commit `.env`** — pastikan `.gitignore` sudah include `.env`
3. **Pakai env variables** di hosting, bukan hardcode di kode
4. **Rotate API keys** kalau curiga bocor
5. **Set CORS** kalau buka endpoint untuk publik (sudah handle di `next.config.js`)
6. **Rate limit** kalau aplikasi viral (bisa pakai middleware Next.js)

---

# 📞 Bantuan

Stuck di salah satu step? Screenshot pesan error dan kembali ke chat. Saya bantu debug.

**Selamat deploy!** 🚀📈
