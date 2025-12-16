# 🚀 Démarrage rapide

## 1. Installation

```bash
cd reddit-automation
npm install
```

## 2. Configuration

1. Copie `.env.example` vers `.env`
2. Configure les variables :
   - `DATABASE_URL` : URL de ta base PostgreSQL (celle du site principal avec la FAQ)
   - `ANTHROPIC_API_KEY` : Ta clé Claude API
   - `REDDIT_*` : Identifiants Reddit (voir `SETUP_REDDIT.md`)

## 3. Configuration Reddit

Suis les instructions dans `SETUP_REDDIT.md` pour créer une app Reddit et obtenir les identifiants.

## 4. Lancer le projet

### Mode développement
```bash
npm run dev
```

### Mode production
```bash
npm run build
npm start
```

Le scheduler démarre automatiquement et vérifie les nouvelles questions toutes les 2 heures.

## 5. Dashboard

Accède à `http://localhost:3000/dashboard` pour voir les statistiques.

## 6. Déclencher manuellement

Tu peux déclencher l'automatisation manuellement via :
- Le bouton dans le dashboard
- L'API : `POST /api/cron` (avec `Authorization: Bearer CRON_SECRET` si configuré)

## 🔧 Comment ça marche

1. **Surveillance** : Le système vérifie la table `faq_entries` de ta base de données toutes les 2h
2. **Filtrage** : Seules les questions contenant les mots-clés configurés sont traitées
3. **Génération** : Claude génère une réponse naturelle et conversationnelle
4. **Publication** : La réponse est postée sur Reddit avec un délai minimum entre chaque post
5. **Tracking** : Les posts sont enregistrés dans la table `reddit_posts`

## ⚠️ Important

- Respecte les règles Reddit (pas de spam)
- Utilise un compte Reddit dédié
- Le délai minimum entre posts est configurable (défaut : 120 min)
- Les posts sont espacés automatiquement pour éviter les shadowbans

