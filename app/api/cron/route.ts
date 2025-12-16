import { NextResponse } from 'next/server'
import { runManual } from '@/lib/scheduler'

/**
 * Endpoint pour déclencher manuellement l'automatisation
 * Peut être appelé par un service externe (n8n, cron job, etc.)
 */
export async function POST(request: Request) {
  try {
    // Vérifier une clé API si nécessaire
    const authHeader = request.headers.get('authorization')
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    await runManual()
    
    return NextResponse.json({ 
      success: true,
      message: 'Automatisation déclenchée',
    })
  } catch (error: any) {
    console.error('Erreur cron:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

