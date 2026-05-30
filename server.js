require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const fetch   = require('node-fetch');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── CORS — autorise uniquement ton domaine GitHub Pages ───────────────────────
const ALLOWED_ORIGINS = [
  'https://marcelaagbassi-create.github.io',  // ← ton GitHub Pages
  'http://localhost:3000',                      // dev local
  'http://localhost:5500',                      // Live Server VS Code
];

app.use(cors({
  origin: (origin, callback) => {
    // Autoriser les requêtes sans origin (Postman, curl)
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error(`CORS bloqué pour l'origine : ${origin}`));
  },
  methods: ['POST', 'GET', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    service: 'SOMA API Proxy',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ── POST /api/chat — proxy vers Anthropic ─────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Clé API manquante sur le serveur.' });
  }

  const { messages, system, max_tokens, model } = req.body;

  // Validation basique
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Paramètre "messages" invalide.' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':         'application/json',
        'x-api-key':            apiKey,
        'anthropic-version':    '2023-06-01',
      },
      body: JSON.stringify({
        model:      model      || 'claude-sonnet-4-20250514',
        max_tokens: max_tokens || 1000,
        system:     system     || 'Tu es SOMA, un assistant IA intelligent et bienveillant.',
        messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('[SOMA] Erreur Anthropic:', data);
      return res.status(response.status).json({ error: data.error?.message || 'Erreur Anthropic' });
    }

    res.json(data);

  } catch (err) {
    console.error('[SOMA] Erreur serveur:', err.message);
    res.status(500).json({ error: 'Erreur interne du serveur.' });
  }
});

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route introuvable' }));

// ── Démarrage ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✦ SOMA Server en ligne → http://localhost:${PORT}`);
  console.log(`  Clé API : ${process.env.ANTHROPIC_API_KEY ? '✓ chargée' : '✗ MANQUANTE'}`);
});
