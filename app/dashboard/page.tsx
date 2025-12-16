'use client'

import { useEffect, useState } from 'react'

interface Stats {
  totalPosts: number
  postsToday: number
  postsThisWeek: number
  lastPostDate: string | null
  pendingQuestions: number
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    try {
      const res = await fetch('/api/stats')
      const data = await res.json()
      setStats(data)
    } catch (error) {
      console.error('Erreur récupération stats:', error)
    } finally {
      setLoading(false)
    }
  }

  async function triggerManual() {
    try {
      const res = await fetch('/api/cron', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        alert('✅ Automatisation déclenchée !')
        setTimeout(fetchStats, 2000)
      }
    } catch (error) {
      alert('❌ Erreur lors du déclenchement')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen p-8">
        <div className="max-w-6xl mx-auto">
          <p>Chargement...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">📊 Dashboard Reddit Automation</h1>
          <button
            onClick={triggerManual}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            🚀 Déclencher manuellement
          </button>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm text-gray-500 mb-2">Total posts</h3>
              <p className="text-3xl font-bold">{stats.totalPosts}</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm text-gray-500 mb-2">Aujourd&apos;hui</h3>
              <p className="text-3xl font-bold">{stats.postsToday}</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm text-gray-500 mb-2">Cette semaine</h3>
              <p className="text-3xl font-bold">{stats.postsThisWeek}</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm text-gray-500 mb-2">Questions en attente</h3>
              <p className="text-3xl font-bold">{stats.pendingQuestions}</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Dernier post</h2>
          {stats?.lastPostDate ? (
            <p className="text-gray-600">
              {new Date(stats.lastPostDate).toLocaleString('fr-FR')}
            </p>
          ) : (
            <p className="text-gray-400">Aucun post pour le moment</p>
          )}
        </div>
      </div>
    </main>
  )
}

