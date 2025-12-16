import cron from 'node-cron'
import { getRelevantUnpostedQuestions } from './faq-monitor'
import { processAndPostFAQ, getConfiguredSubreddits } from './reddit-poster'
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
    // Récupérer les questions pertinentes
    const questions = await getRelevantUnpostedQuestions()
    console.log(`📋 ${questions.length} questions pertinentes trouvées`)
    
    if (questions.length === 0) {
      console.log('✅ Aucune nouvelle question à traiter')
      isProcessing = false
      return
    }
    
    // Prendre la première question non traitée
    const question = questions[0]
    const subreddits = getConfiguredSubreddits()
    
    // Choisir un subreddit aléatoire
    const subreddit = subreddits[Math.floor(Math.random() * subreddits.length)]
    
    // Vérifier le délai minimum entre posts
    const delayMinutes = parseInt(process.env.POST_DELAY_MINUTES || '120')
    const lastPost = await query(
      `SELECT posted_at FROM reddit_posts 
       ORDER BY posted_at DESC LIMIT 1`
    ).catch(() => ({ rows: [] }))
    
    if (lastPost.rows.length > 0) {
      const lastPostDate = new Date(lastPost.rows[0].posted_at)
      const now = new Date()
      const minutesSinceLastPost = (now.getTime() - lastPostDate.getTime()) / 1000 / 60
      
      if (minutesSinceLastPost < delayMinutes) {
        console.log(`⏳ Délai non respecté (${Math.round(minutesSinceLastPost)}/${delayMinutes} min), skip...`)
        isProcessing = false
        return
      }
    }
    
    // Traiter la question
    await processFAQQuestion(question, subreddit)
    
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
  // Exécute toutes les 2 heures
  cron.schedule('0 */2 * * *', () => {
    runAutomation()
  })
  
  console.log('⏰ Scheduler Reddit démarré (toutes les 2h)')
  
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

