# 🔴 Configuration Reddit API

Pour utiliser ce système, tu dois créer une application Reddit et obtenir les identifiants.

## Étapes

1. **Aller sur https://www.reddit.com/prefs/apps**
2. **Cliquer sur "create another app"** (en bas)
3. **Remplir le formulaire :**
   - **Name** : `RedditAutomation` (ou ce que tu veux)
   - **Type** : Sélectionner **"script"**
   - **Description** : `Automatisation pour partager du contenu utile`
   - **About URL** : Laisser vide ou mettre ton site
   - **Redirect URI** : `http://localhost:3000` (obligatoire mais pas utilisé)
4. **Cliquer sur "create app"**
5. **Récupérer les identifiants :**
   - **Client ID** : C'est la chaîne sous le nom de l'app (ex: `abc123def456`)
   - **Client Secret** : Le "secret" affiché (ex: `xyz789_secret_abc`)

## Variables d'environnement

Ajoute dans ton `.env` :

```env
REDDIT_CLIENT_ID=abc123def456
REDDIT_CLIENT_SECRET=xyz789_secret_abc
REDDIT_USERNAME=ton_username_reddit
REDDIT_PASSWORD=ton_password_reddit
REDDIT_USER_AGENT=RedditAutomation/1.0 by /u/ton_username
```

**Important :**
- Le `REDDIT_USER_AGENT` doit suivre le format : `AppName/Version by /u/username`
- Utilise un compte Reddit dédié (pas ton compte principal)
- Respecte les règles Reddit : pas de spam, délais entre posts

## Subreddits

Configure les subreddits où tu veux poster dans `.env` :

```env
REDDIT_SUBREDDITS=r/france,r/conseils,r/besoindeparler
```

## Délai entre posts

Par défaut : 120 minutes (2h) entre chaque post pour éviter le spam.

```env
POST_DELAY_MINUTES=120
```

