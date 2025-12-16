import cron from 'node-cron'
import { getRelevantUnpostedQuestions } from './faq-monitor'
import { processAndPostFAQ, getConfiguredSubreddits } from './reddit-poster'
import { getNewPosts, getRecentComments, isRelevantContent, hasAlreadyReplied } from './reddit-monitor'
import { respondToPost, respondToComment } from './reddit-responder'
import { buildKarma } from './karma-builder'
import { query } from './db'

let lastProcessedDate: Date | null = null
let isProcessing = false

/**
 * Traite une question FAQ et la poste sur Reddit
 */
async function processFAQQuestion(faq: any, subreddit: string): Promise<boolean> {
  try {
    console.log(`📝 Traitement FAQ #${faq.id} pour ${subreddit}...`)
    
    const result = await processAndPostFAQ(faq, subreddit)
    
    if (result.success) {
      console.log(`✅ Posté avec succès: ${result.url}`)
      
      // Enregistrer dans la base (créer table si nécessaire)
      try {
        await query(`
          CREATE TABLE IF NOT EXISTS reddit_posts (
            id SERIAL PRIMARY KEY,
            faq_id INTEGER REFERENCES faq_entries(id),
            reddit_post_id VARCHAR(255),
            reddit_url TEXT,
            subreddit VARCHAR(255),
            posted_at TIMESTAMP DEFAULT NOW()
          )
        `)
        
        await query(
          `INSERT INTO reddit_posts (faq_id, reddit_post_id, reddit_url, subreddit) 
           VALUES ($1, $2, $3, $4)`,
          [faq.id, result.postId, result.url, subreddit]
        )
      } catch (err) {
        console.error('Erreur enregistrement post:', err)
      }
      
      return true
    } else {
      console.error(`❌ Erreur: ${result.error}`)
      return false
    }
  } catch (error) {
    console.error(`❌ Erreur traitement FAQ #${faq.id}:`, error)
    return false
  }
}

/**
 * Surveille Reddit et répond aux questions pertinentes
 */
async function monitorAndRespond() {
  try {
    console.log('🔍 Surveillance Reddit en cours...')
    const subreddits = getConfiguredSubreddits()
    
    // Vérifier le délai minimum entre réponses
    const delayMinutes = parseInt(process.env.RESPONSE_DELAY_MINUTES || '180') // 3h par défaut
    const lastResponse = await query(
      `SELECT responded_at FROM reddit_responses 
       ORDER BY responded_at DESC LIMIT 1`
    ).catch(() => ({ rows: [] }))
    
    if (lastResponse.rows.length > 0) {
      const lastResponseDate = new Date(lastResponse.rows[0].responded_at)
      const now = new Date()
      const minutesSinceLastResponse = (now.getTime() - lastResponseDate.getTime()) / 1000 / 60
      
      if (minutesSinceLastResponse < delayMinutes) {
        console.log(`⏳ Délai non respecté (${Math.round(minutesSinceLastResponse)}/${delayMinutes} min)`)
        return false
      }
    }
    
    // Parcourir les subreddits
    for (const subreddit of subreddits) {
      console.log(`📡 Surveillance de ${subreddit}...`)
      
      // Récupérer les nouveaux posts
      const posts = await getNewPosts(subreddit, 25)
      console.log(`📋 ${posts.length} posts récupérés`)
      
      for (const post of posts) {
        // Vérifier si pertinent
        const text = `${post.title} ${post.selftext}`.toLowerCase()
        if (!isRelevantContent(text)) {
          continue
        }
        
        // Vérifier si déjà répondu
        if (await hasAlreadyReplied(post.id)) {
          continue
        }
        
        // Vérifier que le post n'est pas trop vieux (max 24h)
        const postAge = (Date.now() / 1000 - post.created_utc) / 3600
        if (postAge > 24) {
          continue
        }
        
        // Générer un délai aléatoire réaliste (2-6 heures après la création du post)
        const delayHours = 2 + Math.random() * 4
        const shouldRespond = postAge >= delayHours
        
        if (shouldRespond) {
          console.log(`💬 Réponse à un post pertinent: "${post.title.substring(0, 50)}..."`)
          const result = await respondToPost(post)
          
          if (result.success) {
            console.log(`✅ Réponse postée: ${result.url}`)
            return true // Une réponse par cycle
          }
        }
      }
      
      // Récupérer les commentaires récents
      const comments = await getRecentComments(subreddit, 50)
      console.log(`💬 ${comments.length} commentaires récupérés`)
      
      for (const comment of comments) {
        // Vérifier si pertinent
        if (!isRelevantContent(comment.body)) {
          continue
        }
        
        // Vérifier si déjà répondu
        if (await hasAlreadyReplied(comment.postId, comment.id)) {
          continue
        }
        
        // Vérifier que le commentaire n'est pas trop vieux (max 12h)
        const commentAge = (Date.now() / 1000 - comment.created_utc) / 3600
        if (commentAge > 12) {
          continue
        }
        
        // Générer un délai aléatoire réaliste (1-3 heures après le commentaire)
        const delayHours = 1 + Math.random() * 2
        const shouldRespond = commentAge >= delayHours
        
        if (shouldRespond) {
          console.log(`💬 Réponse à un commentaire pertinent: "${comment.body.substring(0, 50)}..."`)
          const result = await respondToComment(comment)
          
          if (result.success) {
            console.log(`✅ Réponse postée: ${result.url}`)
            return true // Une réponse par cycle
          }
        }
      }
    }
    
    return false
  } catch (error) {
    console.error('❌ Erreur surveillance Reddit:', error)
    return false
  }
}

/**
 * Fonction principale de traitement automatique
 */
async function runAutomation() {
  if (isProcessing) {
    console.log('⏳ Traitement déjà en cours, skip...')
    return
  }
  
  isProcessing = true
  console.log('🚀 Démarrage automatisation Reddit...')
  
  try {
    // 1. Surveiller Reddit et répondre aux questions pertinentes
    const responded = await monitorAndRespond()
    
    if (!responded) {
      // 2. Si pas de réponse, faire du karma building (30% de chance)
      if (Math.random() < 0.3) {
        console.log('📈 Karma building...')
        await buildKarma()
      }
      
      // 3. Sinon, poster depuis la FAQ (ancien système, optionnel)
      const questions = await getRelevantUnpostedQuestions()
      if (questions.length > 0 && Math.random() < 0.2) { // 20% de chance
        console.log('📋 Post depuis FAQ...')
        const question = questions[0]
        const subreddits = getConfiguredSubreddits()
        const subreddit = subreddits[Math.floor(Math.random() * subreddits.length)]
        await processFAQQuestion(question, subreddit)
      }
    }
    
    lastProcessedDate = new Date()
    console.log('✅ Automatisation terminée')
  } catch (error) {
    console.error('❌ Erreur automatisation:', error)
  } finally {
    isProcessing = false
  }
}

/**
 * Démarre le scheduler cron
 */
export function startScheduler() {
  // Exécute toutes les 3 heures (surveillance Reddit)
  cron.schedule('0 */3 * * *', () => {
    runAutomation()
  })
  
  console.log('⏰ Scheduler Reddit démarré (toutes les 3h)')
  
  // Exécute aussi au démarrage (après 5 min pour laisser le temps à l'app de démarrer)
  setTimeout(() => {
    runAutomation()
  }, 5 * 60 * 1000)
}

/**
 * Exécute manuellement l'automatisation (pour tests)
 */
export async function runManual() {
  await runAutomation()
}

