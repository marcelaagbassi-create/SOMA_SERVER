require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const fetch   = require('node-fetch');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── CORS — large pour éviter les blocages GitHub Pages ────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    // Autorise tout — la sécurité est gérée par la clé API côté serveur
    // Tu peux restreindre plus tard si besoin
    callback(null, true);
  },
  methods: ['POST', 'GET', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Répondre aux preflight OPTIONS
app.options('*', cors());

app.use(express.json({ limit: '10mb' }));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/', (req, res) => res.json({
  status: 'online',
  service: 'SOMA API Proxy — Mistral Large',
  version: '1.0.0',
  timestamp: new Date().toISOString(),
}));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ── POST /api/chat ─────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.MISTRAL_API_KEY;

  if (!apiKey) {
    console.error('[SOMA] MISTRAL_API_KEY manquante !');
    return res.status(500).json({ error: 'Clé API manquante sur le serveur.' });
  }

  const { messages, system, max_tokens, model } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Paramètre "messages" invalide.' });
  }

  // Mistral : system message en premier dans le tableau
  const mistralMessages = system
    ? [{ role: 'system', content: system }, ...messages]
    : messages;

  console.log(`[SOMA] /api/chat — model: ${model || 'mistral-large-latest'}, messages: ${messages.length}`);

  try {
    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Accept':        'application/json',
      },
      body: JSON.stringify({
        model:      model      || 'mistral-large-latest',
        max_tokens: max_tokens || 1024,
        messages:   mistralMessages,
      }),
    });

    const raw = await response.text();
    console.log(`[SOMA] Mistral status: ${response.status}`);

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      console.error('[SOMA] Réponse Mistral non-JSON:', raw.slice(0, 200));
      return res.status(500).json({ error: 'Réponse invalide de Mistral AI.' });
    }

    if (!response.ok) {
      console.error('[SOMA] Erreur Mistral:', data);
      return res.status(response.status).json({
        error: data.message || data.error?.message || `Erreur Mistral (${response.status})`
      });
    }

    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      console.error('[SOMA] Pas de contenu dans la réponse:', data);
      return res.status(500).json({ error: 'Réponse vide de Mistral AI.' });
    }

    // Retourne le format normalisé attendu par index.html
    res.json({ content: [{ type: 'text', text }] });

  } catch (err) {
    console.error('[SOMA] Erreur fetch Mistral:', err.message);
    res.status(500).json({ error: `Erreur serveur: ${err.message}` });
  }
});

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route introuvable' }));

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✦ SOMA Server → http://localhost:${PORT}`);
  console.log(`  Mistral API : ${process.env.MISTRAL_API_KEY ? '✓ chargée' : '✗ MANQUANTE !!!'}`);
});
