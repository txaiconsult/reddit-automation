export default function Home() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">
          🤖 Reddit Automation
        </h1>
        <p className="text-gray-600 mb-8">
          Système d&apos;automatisation pour publier sur Reddit à partir de la FAQ dynamique
        </p>
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Statut du système</h2>
          <p className="text-gray-600">
            Accédez au <a href="/dashboard" className="text-blue-600 hover:underline">dashboard</a> pour voir les statistiques.
          </p>
        </div>
      </div>
    </main>
  )
}

