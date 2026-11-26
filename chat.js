'use strict';
const { chatHandler, corsHeaders } = require('../lib/handlers');

module.exports = async (req, res) => {
  const out = await chatHandler({ method: req.method, body: req.body });
  for (const [k, v] of Object.entries(corsHeaders())) res.setHeader(k, v);
  res.setHeader('Cache-Control', 'no-store');
  res.status(out.status);
  return out.json ? res.json(out.json) : res.end();
};
