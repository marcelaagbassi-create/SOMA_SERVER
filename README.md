# ✦ SOMA — Serveur Proxy Render

Proxy Node.js/Express qui cache ta clé API Anthropic côté serveur.

## Déploiement sur Render

### 1. Crée un repo GitHub séparé
```bash
git init
git add .
git commit -m "feat: SOMA server"
git branch -M main
git remote add origin https://github.com/TON-USERNAME/soma-server.git
git push -u origin main
```

### 2. Sur render.com
1. **New → Web Service**
2. Connecte ton repo `soma-server`
3. Paramètres :
   - **Runtime** : Node
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
   - **Plan** : Free

### 3. Variables d'environnement sur Render
Dans **Environment → Add Variable** :

| Clé | Valeur |
|-----|--------|
| `ANTHROPIC_API_KEY` | `sk-ant-ta-cle-ici` |

### 4. Mets à jour app.jsx sur GitHub Pages
Remplace la ligne fetch dans `app.jsx` :
```js
// AVANT
const response = await fetch("https://api.anthropic.com/v1/messages", {

// APRÈS
const response = await fetch("https://soma-server.onrender.com/api/chat", {
```
Et retire le header `x-api-key` du fetch côté client — le serveur s'en charge.

## Routes
- `GET /` — status du serveur
- `GET /health` — health check
- `POST /api/chat` — proxy vers Anthropic
