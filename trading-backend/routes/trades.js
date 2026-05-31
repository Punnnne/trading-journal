const express = require('express');
const router  = express.Router();
const notion  = require('../notion');

// Simple in-memory cache (60s TTL) to avoid hammering Notion API
let cache = { data: null, at: 0 };
const CACHE_TTL = 60_000;

// ── GET /api/trades ──────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const now  = Date.now();
    const bust = req.query.refresh === '1';
    if (!bust && cache.data && now - cache.at < CACHE_TTL) {
      return res.json({ source: 'cache', trades: cache.data });
    }
    const trades = await notion.fetchAllTrades();
    cache = { data: trades, at: now };
    res.json({ source: 'notion', trades });
  } catch (err) { next(err); }
});

// ── POST /api/trades ─────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const { pair, result, session, tradeDate } = req.body;
    if (!pair || !result || !session || !tradeDate) {
      return res.status(400).json({
        error: 'Thiếu field bắt buộc: pair, result, session, tradeDate',
      });
    }
    const trade = await notion.createTrade(req.body);
    cache.data = null;
    res.status(201).json({ trade });
  } catch (err) { next(err); }
});

// ── DELETE /api/trades/:id ───────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    await notion.deleteTrade(req.params.id);
    cache.data = null;
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
