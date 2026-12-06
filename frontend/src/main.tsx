/**
 * Main application entry point
 *
 * Sets up React, TanStack Query, and renders the root App component
 */

import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { ThemePreview } from './components/themes/ThemePreview'
import './index.css'
import { syncWithOtherTabs } from './lib/storageSync'
import { useDatasetStore } from './stores/datasetStore'
import { useVisualizationStore } from './stores/visualizationStore'
import { useWorkspaceStore } from './stores/workspaceStore'
import { useActivityStore } from './stores/activityStore'
import { useEncodingStore } from './stores/encodingStore'
import { useBrushStore } from './stores/brushStore'
import { useThemeStore } from './stores/themeStore'

/**
 * Keep the saved stores in step with other browser tabs, so brushing and
 * layout changes in one tab show up in the others.
 */
const SAVED_STORES = [
  { key: 'pgobi-dataset', persist: useDatasetStore.persist },
  { key: 'pgobi-visualization-state', persist: useVisualizationStore.persist },
  { key: 'pgobi-workspace', persist: useWorkspaceStore.persist },
  { key: 'pgobi_activity_log', persist: useActivityStore.persist },
  { key: 'pgobi-encodings', persist: useEncodingStore.persist },
  { key: 'pgobi-brushes', persist: useBrushStore.persist },
  { key: 'pgobi-theme', persist: useThemeStore.persist },
]
SAVED_STORES.forEach(({ key, persist }) => syncWithOtherTabs(key, persist))

/**
 * Create TanStack Query client
 *
 * Configuration:
 * - Retry failed queries 1 time (useful for transient network errors)
 * - Cache data for 5 minutes (staleTime)
 * - Keep unused data in cache for 10 minutes (gcTime)
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
    },
  },
})

/**
 * Render the React application
 */
/** ?view=themes opens the theme preview page instead of the app */
const showThemePreview = new URLSearchParams(window.location.search).get('view') === 'themes'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {showThemePreview ? <ThemePreview /> : <App />}
    </QueryClientProvider>
  </React.StrictMode>
)
