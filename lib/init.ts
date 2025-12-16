// Fichier d'initialisation qui démarre le scheduler
// Importé dans server.ts ou dans un middleware Next.js

import { startScheduler } from './scheduler'

let schedulerStarted = false

export function initScheduler() {
  if (schedulerStarted) {
    return
  }
  
  if (typeof window === 'undefined') {
    // Seulement côté serveur
    startScheduler()
    schedulerStarted = true
    console.log('✅ Scheduler initialisé')
  }
}

// Auto-démarrage si ce fichier est importé
if (process.env.NODE_ENV !== 'test') {
  initScheduler()
}

