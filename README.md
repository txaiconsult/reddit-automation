# 🤖 Reddit Automation - Auto-publication intelligente

Système d'automatisation pour publier sur Reddit à partir des questions de la FAQ dynamique.

## 🎯 Fonctionnalités

- ✅ Surveillance automatique de la FAQ dynamique
- ✅ Filtrage intelligent des questions pertinentes
- ✅ Génération de réponses naturelles avec Claude API
- ✅ Publication automatique sur Reddit avec délai réaliste
- ✅ Évite le spam et les shadowbans

## 🚀 Installation

```bash
npm install
```

## ⚙️ Configuration

1. Copiez `.env.example` vers `.env`
2. Remplissez les variables d'environnement :
   - `DATABASE_URL` : URL de la base de données PostgreSQL (site principal)
   - `ANTHROPIC_API_KEY` : Clé API Claude
   - `REDDIT_*` : Identifiants Reddit API
   - `MAIN_SITE_URL` : URL du site principal

## 📋 Utilisation

### Mode développement
```bash
npm run dev
```

### Mode production
```bash
npm run build
npm start
```

## 🔧 Architecture

- `lib/faq-monitor.ts` : Surveillance de la FAQ
- `lib/claude-generator.ts` : Génération de réponses avec Claude
- `lib/reddit-poster.ts` : Publication sur Reddit
- `app/api/cron/route.ts` : Endpoint cron pour l'automatisation
- `app/dashboard/page.tsx` : Dashboard de monitoring

## 📝 Notes

- Les posts sont espacés de 2h minimum pour éviter le spam
- Seules les questions contenant les mots-clés configurés sont traitées
- Les réponses sont générées de manière naturelle et conversationnelle

