'use strict';
const { modelsHandler, corsHeaders } = require('../lib/handlers');

module.exports = async (req, res) => {
  const out = await modelsHandler({ method: req.method });
  for (const [k, v] of Object.entries(corsHeaders())) res.setHeader(k, v);
  res.setHeader('Cache-Control', 'no-store');
  res.status(out.status);
  return out.json ? res.json(out.json) : res.end();
};
