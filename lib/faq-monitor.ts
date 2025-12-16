import { query } from './db'

export interface FAQEntry {
  id: number
  question: string
  answer: string
  keywords: string[]
  created_at: Date
  normalized_question: string
}

/**
 * Récupère les nouvelles questions de la FAQ depuis la dernière vérification
 */
export async function getNewFAQEntries(lastCheckDate?: Date): Promise<FAQEntry[]> {
  let sql = `
    SELECT id, question, answer, keywords, created_at, normalized_question
    FROM faq_entries
    WHERE source = 'ia-chat'
  `
  
  const params: any[] = []
  
  if (lastCheckDate) {
    sql += ` AND created_at > $1`
    params.push(lastCheckDate)
  }
  
  sql += ` ORDER BY created_at DESC LIMIT 50`
  
  const result = await query(sql, params)
  return result.rows.map(row => ({
    ...row,
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    created_at: new Date(row.created_at),
  }))
}

/**
 * Vérifie si une question contient les mots-clés pertinents
 */
export function isRelevantQuestion(
  question: string,
  answer: string,
  keywords: string[] = []
): boolean {
  const filterKeywords = process.env.KEYWORDS_FILTER?.split(',') || [
    'prix',
    'remboursement',
    'appareil',
    'auditif',
    'audition',
    'mutuelle',
    '100% santé',
  ]
  
  const text = `${question} ${answer}`.toLowerCase()
  const questionKeywords = keywords.map(k => k.toLowerCase())
  
  // Vérifie si au moins un mot-clé de filtre est présent
  return filterKeywords.some(keyword => 
    text.includes(keyword.toLowerCase()) || 
    questionKeywords.includes(keyword.toLowerCase())
  )
}

/**
 * Récupère les questions pertinentes non encore postées
 */
export async function getRelevantUnpostedQuestions(): Promise<FAQEntry[]> {
  const entries = await getNewFAQEntries()
  const relevant = entries.filter(entry => 
    isRelevantQuestion(entry.question, entry.answer, entry.keywords)
  )
  
  // Vérifier lesquelles ont déjà été postées (via table reddit_posts si elle existe)
  // Pour l'instant, on retourne toutes les pertinentes
  return relevant
}

