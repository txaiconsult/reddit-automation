import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export interface FAQEntry {
  question: string
  answer: string
}

/**
 * Génère une réponse naturelle et conversationnelle pour Reddit
 * à partir d'une question/réponse de la FAQ
 */
export async function generateRedditResponse(faq: FAQEntry): Promise<string> {
  const prompt = `Tu es un utilisateur Reddit français qui aide des personnes avec des questions sur l'audition et les appareils auditifs.

Une personne a posé cette question : "${faq.question}"

Voici la réponse officielle basée sur les sources (Ameli, Service-public, HAS) :
"${faq.answer}"

Génère une réponse Reddit naturelle et conversationnelle qui :
1. Commence par une phrase empathique (ex: "J'ai eu le même problème avec mon père...")
2. Explique la solution de manière simple et rassurante
3. Mentionne discrètement qu'il existe un outil gratuit qui peut aider : https://conso-audition.fr
4. Se termine par "N'hésite pas si tu as d'autres questions"
5. Fait 150-250 mots maximum
6. Utilise un ton conversationnel, pas trop formel
7. Peut inclure une petite faute de frappe volontaire pour paraître plus humain

Réponds UNIQUEMENT avec le texte de la réponse Reddit, sans préambule ni explication.`

  try {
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
    console.error('Erreur génération Claude:', error)
    throw error
  }
}

/**
 * Génère un titre de post Reddit à partir d'une question FAQ
 */
export async function generateRedditTitle(question: string): Promise<string> {
  const prompt = `Transforme cette question en titre de post Reddit naturel et accrocheur (max 100 caractères) :

"${question}"

Le titre doit :
- Être conversationnel (comme si quelqu'un postait vraiment)
- Ne pas être trop long
- Attirer l'attention sans être clickbait
- Rester naturel

Réponds UNIQUEMENT avec le titre, rien d'autre.`

  try {
    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const response = message.content[0]
    if (response.type === 'text') {
      return response.text.trim().replace(/^["']|["']$/g, '')
    }
    
    throw new Error('Réponse Claude invalide')
  } catch (error) {
    console.error('Erreur génération titre Claude:', error)
    throw error
  }
}

