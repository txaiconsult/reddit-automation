import snoowrap from 'snoowrap'
import { getRedditClient } from './reddit-poster'

const TEST_MODE = process.env.REDDIT_TEST_MODE === 'true' || !process.env.REDDIT_CLIENT_ID

export interface RedditPost {
  id: string
  title: string
  selftext: string
  author: string
  subreddit: string
  url: string
  permalink: string
  created_utc: number
  score: number
  num_comments: number
}

export interface RedditComment {
  id: string
  body: string
  author: string
  postId: string
  postTitle: string
  subreddit: string
  permalink: string
  created_utc: number
  score: number
}

/**
 * Récupère les nouveaux posts d'un subreddit
 */
export async function getNewPosts(
  subreddit: string,
  limit: number = 25
): Promise<RedditPost[]> {
  if (TEST_MODE) {
    console.log(`🧪 [TEST MODE] Simulation de posts depuis ${subreddit}`)
    // Retourner des posts de test
    return [
      {
        id: 'test1',
        title: 'Question sur les remboursements d\'appareils auditifs',
        selftext: 'Bonjour, je cherche des infos sur les remboursements pour les appareils auditifs. Est-ce que la mutuelle rembourse bien ?',
        author: 'test_user',
        subreddit: subreddit.replace(/^r\//, ''),
        url: 'https://reddit.com/test',
        permalink: '/r/test/test1',
        created_utc: Date.now() / 1000 - 3600, // Il y a 1h
        score: 5,
        num_comments: 3,
      },
    ]
  }

  try {
    const r = getRedditClient()
    if (!r) return []
    const subredditName = subreddit.replace(/^r\//, '')
    
    const submissions = await r.getSubreddit(subredditName).getNew({ limit })
    
    return submissions.map((sub: any) => ({
      id: sub.id,
      title: sub.title,
      selftext: sub.selftext || '',
      author: sub.author.name,
      subreddit: sub.subreddit.display_name,
      url: sub.url,
      permalink: sub.permalink,
      created_utc: sub.created_utc,
      score: sub.score,
      num_comments: sub.num_comments,
    }))
  } catch (error: any) {
    console.error(`Erreur récupération posts ${subreddit}:`, error)
    return []
  }
}

/**
 * Récupère les nouveaux commentaires d'un post
 */
export async function getPostComments(postId: string): Promise<RedditComment[]> {
  try {
    const r = getRedditClient()
    const submission = await r.getSubmission(postId).expandReplies({ limit: 10, depth: 2 })
    
    const comments: RedditComment[] = []
    
    submission.comments.forEach((comment: any) => {
      if (comment.body && comment.body !== '[deleted]' && comment.body !== '[removed]') {
        comments.push({
          id: comment.id,
          body: comment.body,
          author: comment.author?.name || '[deleted]',
          postId: submission.id,
          postTitle: submission.title,
          subreddit: submission.subreddit.display_name,
          permalink: comment.permalink,
          created_utc: comment.created_utc,
          score: comment.score,
        })
      }
    })
    
    return comments
  } catch (error: any) {
    console.error(`Erreur récupération commentaires ${postId}:`, error)
    return []
  }
}

/**
 * Récupère les commentaires récents d'un subreddit
 */
export async function getRecentComments(
  subreddit: string,
  limit: number = 50
): Promise<RedditComment[]> {
  if (TEST_MODE) {
    console.log(`🧪 [TEST MODE] Simulation de commentaires depuis ${subreddit}`)
    return [
      {
        id: 'test_comment1',
        body: 'Quel est le prix moyen d\'un appareil auditif ?',
        author: 'test_user2',
        postId: 'test_post',
        postTitle: 'Besoin d\'aide pour ma grand-mère',
        subreddit: subreddit.replace(/^r\//, ''),
        permalink: '/r/test/test_comment1',
        created_utc: Date.now() / 1000 - 1800, // Il y a 30 min
        score: 2,
      },
    ]
  }

  try {
    const r = getRedditClient()
    if (!r) return []
    const subredditName = subreddit.replace(/^r\//, '')
    
    const comments = await r.getSubreddit(subredditName).getComments({ limit })
    
    return comments
      .filter((comment: any) => 
        comment.body && 
        comment.body !== '[deleted]' && 
        comment.body !== '[removed]'
      )
      .map((comment: any) => ({
        id: comment.id,
        body: comment.body,
        author: comment.author?.name || '[deleted]',
        postId: comment.link_id?.replace('t3_', '') || '',
        postTitle: comment.link_title || '',
        subreddit: comment.subreddit?.display_name || subredditName,
        permalink: comment.permalink,
        created_utc: comment.created_utc,
        score: comment.score,
      }))
  } catch (error: any) {
    console.error(`Erreur récupération commentaires ${subreddit}:`, error)
    return []
  }
}

/**
 * Vérifie si un post/commentaire contient des mots-clés pertinents
 */
export function isRelevantContent(
  text: string,
  keywords: string[] = []
): boolean {
  const filterKeywords = keywords.length > 0 
    ? keywords 
    : process.env.KEYWORDS_FILTER?.split(',') || [
        'prix',
        'remboursement',
        'appareil',
        'auditif',
        'audition',
        'mutuelle',
        '100% santé',
        'surdité',
        'acouphène',
        'prothèse auditive',
        'aide auditive',
      ]
  
  const lowerText = text.toLowerCase()
  
  // Vérifie si au moins un mot-clé est présent
  return filterKeywords.some(keyword => 
    lowerText.includes(keyword.toLowerCase().trim())
  )
}

/**
 * Vérifie si on a déjà répondu à un post/commentaire
 */
export async function hasAlreadyReplied(
  postId: string,
  commentId?: string
): Promise<boolean> {
  const { query } = await import('./db')
  
  try {
    const result = await query(
      `SELECT id FROM reddit_responses 
       WHERE reddit_post_id = $1 OR reddit_comment_id = $2`,
      [postId, commentId || postId]
    )
    return result.rows.length > 0
  } catch (error) {
    // Table n'existe pas encore, on considère qu'on n'a pas répondu
    return false
  }
}

