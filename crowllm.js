'use strict';

// Klien tipis untuk CrowLLM (gateway kompatibel OpenAI).
// Endpoint: POST {BASE}/v1/chat/completions  |  GET {BASE}/v1/models

const MAX_MESSAGES = 40;      // riwayat terakhir yang dikirim ke model
const MAX_CHARS = 8000;       // batas panjang per pesan

const DEFAULT_SYSTEM =
  'Kamu adalah GARPITX AI, asisten AI berbahasa Indonesia yang ramah, jelas, dan langsung ke inti. ' +
  'GARPITX AI dibuat oleh bagasneee. Jawab dalam bahasa yang dipakai pengguna.';

const baseUrl = () => (process.env.CROWLLM_BASE_URL || 'https://crowllm.com').replace(/\/+$/, '');
const toInt = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
const toNum = (v, d) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

// Hanya role user/assistant dari klien yang diterima; "system" selalu dari server.
function cleanMessages(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_MESSAGES);
}

async function fetchWithTimeout(url, options, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (e) {
    if (e.name === 'AbortError') throw httpError(504, 'CrowLLM terlalu lama merespons. Coba lagi.');
    throw httpError(502, 'Gagal menghubungi CrowLLM: ' + e.message);
  } finally {
    clearTimeout(timer);
  }
}

async function chat(rawMessages) {
  const apiKey = process.env.CROWLLM_API_KEY;
  const model = process.env.CROWLLM_MODEL;
  if (!apiKey) throw httpError(500, 'CROWLLM_API_KEY belum diisi di environment.');
  if (!model) throw httpError(500, 'CROWLLM_MODEL belum diisi di environment. Cek daftar model di /api/models.');

  const messages = cleanMessages(rawMessages);
  if (!messages.length) throw httpError(400, 'Pesan kosong.');

  const res = await fetchWithTimeout(
    `${baseUrl()}/v1/chat/completions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: process.env.SYSTEM_PROMPT || DEFAULT_SYSTEM }, ...messages],
        temperature: toNum(process.env.TEMPERATURE, 0.7),
        max_tokens: toInt(process.env.MAX_TOKENS, 1024),
      }),
    },
    toInt(process.env.TIMEOUT_MS, 50000)
  );

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.error?.message || data?.message || `HTTP ${res.status}`;
    const hint = res.status === 401 || res.status === 403 ? ' (cek CROWLLM_API_KEY)' : '';
    throw httpError(502, `CrowLLM menolak permintaan: ${detail}${hint}`);
  }

  let reply = data?.choices?.[0]?.message?.content;
  if (Array.isArray(reply)) reply = reply.map((p) => p?.text || '').join('');
  if (typeof reply !== 'string' || !reply.trim()) throw httpError(502, 'CrowLLM mengembalikan balasan kosong.');

  return { reply: reply.trim(), model: data.model || model, usage: data.usage || null };
}

async function listModels() {
  const res = await fetchWithTimeout(`${baseUrl()}/v1/models`, { headers: { Accept: 'application/json' } }, 15000);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw httpError(502, `Gagal mengambil daftar model (HTTP ${res.status}).`);
  const ids = (data?.data || []).map((m) => m.id).filter(Boolean);
  return { current: process.env.CROWLLM_MODEL || null, count: ids.length, models: ids };
}

module.exports = { chat, listModels, httpError };
