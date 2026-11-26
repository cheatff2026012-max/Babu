'use strict';

const { chat, listModels } = require('./crowllm');

function parseBody(body) {
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return body || {};
}

function corsHeaders() {
  const origin = process.env.ALLOWED_ORIGIN; // kosong = hanya same-origin
  return origin
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }
    : {};
}

// Mengembalikan { status, json? } supaya bisa dipakai Vercel dan server lokal.
async function chatHandler({ method, body }) {
  if (method === 'OPTIONS') return { status: 204 };
  if (method !== 'POST') return { status: 405, json: { error: 'Gunakan POST.' } };
  try {
    const out = await chat(parseBody(body).messages);
    return { status: 200, json: out };
  } catch (e) {
    // "reply" ikut dikirim agar pesan error tampil langsung di chat GARPITX AI.
    return { status: e.status || 500, json: { error: e.message, reply: '⚠️ ' + e.message } };
  }
}

async function modelsHandler({ method }) {
  if (method === 'OPTIONS') return { status: 204 };
  if (method !== 'GET') return { status: 405, json: { error: 'Gunakan GET.' } };
  try {
    return { status: 200, json: await listModels() };
  } catch (e) {
    return { status: e.status || 500, json: { error: e.message } };
  }
}

module.exports = { chatHandler, modelsHandler, corsHeaders };
