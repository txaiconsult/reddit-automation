import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getRelevantUnpostedQuestions } from '@/lib/faq-monitor'

export async function GET() {
  try {
    // Créer la table si elle n'existe pas
    await query(`
      CREATE TABLE IF NOT EXISTS reddit_posts (
        id SERIAL PRIMARY KEY,
        faq_id INTEGER,
        reddit_post_id VARCHAR(255),
        reddit_url TEXT,
        subreddit VARCHAR(255),
        posted_at TIMESTAMP DEFAULT NOW()
      )
    `).catch(() => {})

    // Stats des posts
    const totalPosts = await query('SELECT COUNT(*) as count FROM reddit_posts')
      .then(r => parseInt(r.rows[0]?.count || '0'))
      .catch(() => 0)

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const postsToday = await query(
      'SELECT COUNT(*) as count FROM reddit_posts WHERE posted_at >= $1',
      [today]
    ).then(r => parseInt(r.rows[0]?.count || '0')).catch(() => 0)

    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    
    const postsThisWeek = await query(
      'SELECT COUNT(*) as count FROM reddit_posts WHERE posted_at >= $1',
      [weekAgo]
    ).then(r => parseInt(r.rows[0]?.count || '0')).catch(() => 0)

    const lastPost = await query(
      'SELECT posted_at FROM reddit_posts ORDER BY posted_at DESC LIMIT 1'
    ).then(r => r.rows[0]?.posted_at || null).catch(() => null)

    // Questions en attente
    const pendingQuestions = await getRelevantUnpostedQuestions()
      .then(q => q.length)
      .catch(() => 0)

    return NextResponse.json({
      totalPosts,
      postsToday,
      postsThisWeek,
      lastPostDate: lastPost,
      pendingQuestions,
    })
  } catch (error: any) {
    console.error('Erreur stats:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

