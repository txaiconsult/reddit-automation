import snoowrap from 'snoowrap'
import { generateRedditResponse, generateRedditTitle } from './claude-generator'
import { FAQEntry } from './faq-monitor'

let redditClient: snoowrap | null = null

// Mode test : si true, on simule les posts au lieu de vraiment poster
const TEST_MODE = process.env.REDDIT_TEST_MODE === 'true' || !process.env.REDDIT_CLIENT_ID

export function getRedditClient(): snoowrap | null {
  if (TEST_MODE) {
    console.log('⚠️ Mode TEST activé - Reddit ne sera pas utilisé')
    return null
  }

  if (!redditClient) {
    if (!process.env.REDDIT_CLIENT_ID || !process.env.REDDIT_CLIENT_SECRET || 
        !process.env.REDDIT_USERNAME || !process.env.REDDIT_PASSWORD) {
      throw new Error('Reddit credentials are not set')
    }

    redditClient = new snoowrap({
      userAgent: process.env.REDDIT_USER_AGENT || 'RedditAutomation/1.0',
      clientId: process.env.REDDIT_CLIENT_ID,
      clientSecret: process.env.REDDIT_CLIENT_SECRET,
      username: process.env.REDDIT_USERNAME,
      password: process.env.REDDIT_PASSWORD,
    })
  }
  return redditClient
}

export interface PostResult {
  success: boolean
  postId?: string
  url?: string
  error?: string
}

/**
 * Poste une réponse sur Reddit dans un subreddit spécifique
 */
export async function postRedditComment(
  subreddit: string,
  postTitle: string,
  commentText: string
): Promise<PostResult> {
  if (TEST_MODE) {
    console.log('🧪 [TEST MODE] Post simulé:')
    console.log(`   Subreddit: ${subreddit}`)
    console.log(`   Titre: ${postTitle}`)
    console.log(`   Contenu: ${commentText.substring(0, 100)}...`)
    return {
      success: true,
      postId: 'test_' + Date.now(),
      url: 'https://reddit.com/r/test/test_post',
    }
  }

  try {
    const r = getRedditClient()
    if (!r) throw new Error('Reddit client not available')
    
    // Nettoyer le nom du subreddit (enlever r/ si présent)
    const subredditName = subreddit.replace(/^r\//, '')
    
    // Créer un self-post (text post) avec le titre
    const submission = await r.getSubreddit(subredditName).submitSelfpost({
      title: postTitle,
      text: commentText,
    })
    
    return {
      success: true,
      postId: submission.id,
      url: `https://reddit.com${submission.permalink}`,
    }
  } catch (error: any) {
    console.error('Erreur post Reddit:', error)
    return {
      success: false,
      error: error.message || 'Erreur inconnue',
    }
  }
}

/**
 * Poste une réponse à un commentaire existant
 */
export async function replyToRedditComment(
  commentId: string,
  replyText: string
): Promise<PostResult> {
  if (TEST_MODE) {
    console.log('🧪 [TEST MODE] Réponse simulée:')
    console.log(`   Comment ID: ${commentId}`)
    console.log(`   Réponse: ${replyText.substring(0, 100)}...`)
    return {
      success: true,
      postId: 'test_reply_' + Date.now(),
      url: 'https://reddit.com/r/test/test_reply',
    }
  }

  try {
    const r = getRedditClient()
    if (!r) throw new Error('Reddit client not available')
    const comment = r.getComment(commentId)
    const reply = await comment.reply(replyText)
    
    return {
      success: true,
      postId: reply.id,
      url: `https://reddit.com${reply.permalink}`,
    }
  } catch (error: any) {
    console.error('Erreur réponse Reddit:', error)
    return {
      success: false,
      error: error.message || 'Erreur inconnue',
    }
  }
}

/**
 * Traite une FAQ et la poste automatiquement sur Reddit
 */
export async function processAndPostFAQ(
  faq: FAQEntry,
  subreddit: string
): Promise<PostResult> {
  try {
    // Générer le titre et la réponse avec Claude
    const [title, response] = await Promise.all([
      generateRedditTitle(faq.question),
      generateRedditResponse(faq),
    ])
    
    // Poster sur Reddit
    const result = await postRedditComment(subreddit, title, response)
    
    if (result.success) {
      // Enregistrer le post dans la base (si table existe)
      // await saveRedditPost(faq.id, result.postId!, result.url!, subreddit)
    }
    
    return result
  } catch (error: any) {
    console.error('Erreur traitement FAQ:', error)
    return {
      success: false,
      error: error.message || 'Erreur inconnue',
    }
  }
}

/**
 * Récupère les subreddits configurés
 */
export function getConfiguredSubreddits(): string[] {
  const subreddits = process.env.REDDIT_SUBREDDITS || 'r/france'
  return subreddits.split(',').map(s => s.trim())
}
