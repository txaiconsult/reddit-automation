import { generateRedditResponse } from './claude-generator'
import { replyToRedditComment, getRedditClient } from './reddit-poster'
import { RedditPost, RedditComment } from './reddit-monitor'
import { query } from './db'

/**
 * Génère une réponse contextuelle pour un post Reddit
 */
export async function generateResponseForPost(post: RedditPost): Promise<string> {
  // Utiliser Claude pour générer une réponse basée sur le post
  const prompt = `Un utilisateur Reddit a posté ceci :

"${post.title}"

${post.selftext ? `Contenu : "${post.selftext}"` : ''}

Génère une réponse Reddit naturelle et utile qui :
1. Montre de l'empathie et de la compréhension
2. Apporte une vraie valeur (informations basées sur Ameli, Service-public, HAS)
3. Mentionne discrètement qu'il existe un outil gratuit : https://conso-audition.fr
4. Fait 150-250 mots maximum
5. Ton conversationnel, pas trop formel
6. Peut inclure une petite faute de frappe volontaire pour paraître plus humain

Réponds UNIQUEMENT avec le texte de la réponse Reddit, sans préambule.`

  try {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    })

    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const response = message.content[0]
    if (response.type === 'text') {
      return response.text.trim()
    }
    
    throw new Error('Réponse Claude invalide')
  } catch (error) {
    console.error('Erreur génération réponse:', error)
    throw error
  }
}

/**
 * Génère une réponse contextuelle pour un commentaire Reddit
 */
export async function generateResponseForComment(comment: RedditComment): Promise<string> {
  const prompt = `Un utilisateur Reddit a commenté ceci :

"${comment.body}"

Dans le contexte du post : "${comment.postTitle}"

Génère une réponse Reddit naturelle et utile qui :
1. Répond directement à la question/commentaire
2. Apporte une vraie valeur (informations basées sur Ameli, Service-public, HAS)
3. Mentionne discrètement qu'il existe un outil gratuit : https://conso-audition.fr
4. Fait 100-200 mots maximum
5. Ton conversationnel, amical
6. Peut inclure une petite faute de frappe volontaire pour paraître plus humain

Réponds UNIQUEMENT avec le texte de la réponse Reddit, sans préambule.`

  try {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    })

    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 400,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const response = message.content[0]
    if (response.type === 'text') {
      return response.text.trim()
    }
    
    throw new Error('Réponse Claude invalide')
  } catch (error) {
    console.error('Erreur génération réponse:', error)
    throw error
  }
}

/**
 * Répond à un post Reddit
 */
export async function respondToPost(post: RedditPost): Promise<{ success: boolean; url?: string; error?: string }> {
  const TEST_MODE = process.env.REDDIT_TEST_MODE === 'true' || !process.env.REDDIT_CLIENT_ID

  if (TEST_MODE) {
    console.log('🧪 [TEST MODE] Réponse à post simulée:')
    console.log(`   Post: "${post.title}"`)
    const responseText = await generateResponseForPost(post)
    console.log(`   Réponse générée: ${responseText.substring(0, 150)}...`)
    return {
      success: true,
      url: `https://reddit.com/test_response`,
    }
  }

  try {
    const r = getRedditClient()
    if (!r) throw new Error('Reddit client not available')
    const submission = await r.getSubmission(post.id)
    
    // Générer la réponse
    const responseText = await generateResponseForPost(post)
    
    // Poster la réponse
    const comment = await submission.reply(responseText)
    
    // Enregistrer dans la base
    await saveRedditResponse(post.id, undefined, comment.id, comment.permalink)
    
    return {
      success: true,
      url: `https://reddit.com${comment.permalink}`,
    }
  } catch (error: any) {
    console.error('Erreur réponse post:', error)
    return {
      success: false,
      error: error.message || 'Erreur inconnue',
    }
  }
}

/**
 * Répond à un commentaire Reddit
 */
export async function respondToComment(comment: RedditComment): Promise<{ success: boolean; url?: string; error?: string }> {
  const TEST_MODE = process.env.REDDIT_TEST_MODE === 'true' || !process.env.REDDIT_CLIENT_ID

  if (TEST_MODE) {
    console.log('🧪 [TEST MODE] Réponse à commentaire simulée:')
    console.log(`   Commentaire: "${comment.body.substring(0, 100)}..."`)
    const responseText = await generateResponseForComment(comment)
    console.log(`   Réponse générée: ${responseText.substring(0, 150)}...`)
    return {
      success: true,
      url: `https://reddit.com/test_response`,
    }
  }

  try {
    const r = getRedditClient()
    if (!r) throw new Error('Reddit client not available')
    const redditComment = await r.getComment(comment.id)
    
    // Générer la réponse
    const responseText = await generateResponseForComment(comment)
    
    // Poster la réponse
    const reply = await redditComment.reply(responseText)
    
    // Enregistrer dans la base
    await saveRedditResponse(comment.postId, comment.id, reply.id, reply.permalink)
    
    return {
      success: true,
      url: `https://reddit.com${reply.permalink}`,
    }
  } catch (error: any) {
    console.error('Erreur réponse commentaire:', error)
    return {
      success: false,
      error: error.message || 'Erreur inconnue',
    }
  }
}

/**
 * Enregistre une réponse dans la base de données
 */
async function saveRedditResponse(
  postId: string,
  commentId: string | undefined,
  responseId: string,
  responseUrl: string
): Promise<void> {
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS reddit_responses (
        id SERIAL PRIMARY KEY,
        reddit_post_id VARCHAR(255),
        reddit_comment_id VARCHAR(255),
        reddit_response_id VARCHAR(255),
        reddit_response_url TEXT,
        responded_at TIMESTAMP DEFAULT NOW()
      )
    `)
    
    await query(
      `INSERT INTO reddit_responses (reddit_post_id, reddit_comment_id, reddit_response_id, reddit_response_url) 
       VALUES ($1, $2, $3, $4)`,
      [postId, commentId || null, responseId, responseUrl]
    )
  } catch (error) {
    console.error('Erreur enregistrement réponse:', error)
  }
}

