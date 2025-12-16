import { getRedditClient } from './reddit-poster'
import { getConfiguredSubreddits } from './reddit-poster'
import { getNewPosts } from './reddit-monitor'

/**
 * Participe à une discussion non-promotionnelle pour construire du karma
 * Répond à des posts généraux sans mentionner le site
 */
export async function buildKarma(): Promise<boolean> {
  try {
    const r = getRedditClient()
    const subreddits = getConfiguredSubreddits()
    
    // Choisir un subreddit aléatoire
    const subreddit = subreddits[Math.floor(Math.random() * subreddits.length)]
    
    // Récupérer les posts populaires (pas les nouveaux)
    const subredditName = subreddit.replace(/^r\//, '')
    const hotPosts = await r.getSubreddit(subredditName).getHot({ limit: 10 })
    
    // Trouver un post avec beaucoup de commentaires mais où on n'a pas encore répondu
    for (const post of hotPosts) {
      if (post.num_comments > 5 && post.num_comments < 50) {
        // Vérifier qu'on n'a pas déjà répondu
        const { hasAlreadyReplied } = await import('./reddit-monitor')
        if (await hasAlreadyReplied(post.id)) {
          continue
        }
        
        // Générer une réponse générique et utile (sans promotion)
        const genericResponses = [
          "Merci pour le partage, c'est intéressant !",
          "Je suis d'accord avec toi sur ce point.",
          "C'est une bonne question, j'aimerais aussi savoir.",
          "Effectivement, c'est un sujet important.",
        ]
        
        // Parfois, ne pas répondre du tout (pour paraître plus naturel)
        if (Math.random() > 0.3) {
          continue
        }
        
        const response = genericResponses[Math.floor(Math.random() * genericResponses.length)]
        
        try {
          const submission = await r.getSubmission(post.id)
          await submission.reply(response)
          console.log(`✅ Karma building: réponse postée sur ${subreddit}`)
          return true
        } catch (error) {
          console.error('Erreur karma building:', error)
          continue
        }
      }
    }
    
    return false
  } catch (error) {
    console.error('Erreur karma building:', error)
    return false
  }
}

/**
 * Vérifie le karma actuel du compte
 */
export async function getKarma(): Promise<{ linkKarma: number; commentKarma: number }> {
  try {
    const r = getRedditClient()
    const me = await r.getMe()
    
    return {
      linkKarma: me.link_karma,
      commentKarma: me.comment_karma,
    }
  } catch (error) {
    console.error('Erreur récupération karma:', error)
    return { linkKarma: 0, commentKarma: 0 }
  }
}

