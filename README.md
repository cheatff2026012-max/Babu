# GARPITX AI — Node.js + CrowLLM (Vercel)

Frontend `public/index.html` memanggil `/api/chat`. Fungsi Node.js di `api/chat.js` meneruskan chat
ke CrowLLM (`POST https://crowllm.com/v1/chat/completions`) dan membalas `{ "reply": "..." }`.
API key hanya ada di server, tidak pernah dikirim ke browser.

```
api/chat.js       -> endpoint chat (Vercel Function)
api/models.js     -> daftar model CrowLLM (untuk memilih CROWLLM_MODEL)
lib/              -> logika CrowLLM (dipakai api/ dan server lokal)
public/index.html -> frontend GARPITX AI
server.js         -> server lokal untuk tes
vercel.json       -> durasi fungsi 60 dtk + alias /.netlify/functions/chat -> /api/chat
.env.example      -> contoh environment
```

## 1. Ambil key & pilih model
1. Buat API key di https://crowllm.com
2. Lihat model yang tersedia: buka `https://crowllm.com/v1/models` (tanpa key), atau setelah jalan buka `/api/models`.
   Model berakhiran `:free` umumnya gratis, tapi cek harganya dulu di `https://crowllm.com/api/pricing`.

## 2. Tes lokal (Node.js 20.6+)
```bash
cp .env.example .env      # isi CROWLLM_API_KEY dan CROWLLM_MODEL
npm run dev               # http://localhost:3000
```

## 3. Deploy ke Vercel
**Lewat GitHub:** upload folder ini ke repo, lalu *Add New → Project* di vercel.com dan pilih repo itu.
**Lewat CLI:** `npm i -g vercel` lalu `vercel` di dalam folder ini.

Lalu di **Settings → Environment Variables** tambahkan:

| Nama | Isi | Wajib |
|---|---|---|
| `CROWLLM_API_KEY` | key dari crowllm.com | ya |
| `CROWLLM_MODEL` | id model, mis. dari `/api/models` | ya |
| `CROWLLM_BASE_URL` | default `https://crowllm.com` | tidak |
| `SYSTEM_PROMPT` | ganti kepribadian GARPITX AI | tidak |
| `TEMPERATURE`, `MAX_TOKENS`, `TIMEOUT_MS` | default 0.7 / 1024 / 50000 | tidak |

Setelah mengubah environment variable, lakukan **Redeploy** agar berlaku.
File `.env` tidak ikut di-deploy (sudah di `.gitignore`) — Vercel membaca variabel dari dashboard.

## Cek cepat
```bash
curl -X POST https://DOMAIN-KAMU.vercel.app/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"halo"}]}'
```

## Jika error
- `CROWLLM_API_KEY belum diisi` / `CROWLLM_MODEL belum diisi` → isi variabelnya di Vercel lalu Redeploy.
- `CrowLLM menolak permintaan ... (cek CROWLLM_API_KEY)` → key salah/kedaluwarsa.
- Model tidak ditemukan → cocokkan `CROWLLM_MODEL` dengan isi `/api/models`.
- Tombol "Tes" di menu Developer memakai `/api/chat` secara bawaan; kosongkan kolom endpoint di sana.
