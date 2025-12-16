# 🤖 Reddit Automation

Système d'automatisation intelligent qui surveille Reddit et répond automatiquement aux questions pertinentes sur l'audition et les appareils auditifs.

> **Note** : Ce projet est en développement actif. L'accès à l'API Reddit nécessite une approbation préalable.

## 🎯 Fonctionnalités

- ✅ **Surveillance intelligente** : Surveille automatiquement les subreddits configurés
- ✅ **Détection de questions pertinentes** : Identifie les posts/commentaires sur l'audition
- ✅ **Réponses automatiques** : Génère des réponses naturelles avec Claude API
- ✅ **Anti-spam intégré** : Délais réalistes, pas de doublons, respect des règles Reddit
- ✅ **Karma building** : Participe naturellement à d'autres discussions

## 🚀 Installation

```bash
npm install
```

## ⚙️ Configuration

1. Copiez `.env.example` vers `.env`
2. Configurez les variables d'environnement (voir `.env.example`)

## 📋 Utilisation

```bash
# Développement
npm run dev

# Production
npm run build
npm start
```

## 🔧 Architecture

- `lib/reddit-monitor.ts` - Surveillance des subreddits
- `lib/reddit-responder.ts` - Génération et envoi de réponses
- `lib/karma-builder.ts` - Construction de karma
- `lib/claude-generator.ts` - Génération avec Claude API
- `lib/scheduler.ts` - Planification (cron)

## ⚠️ Important

- Respecte les règles Reddit (pas de spam)
- Délai minimum entre réponses : 3h
- Utilise un compte Reddit dédié
- Nécessite une approbation Reddit pour l'API

## 📝 License

MIT
