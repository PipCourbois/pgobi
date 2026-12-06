/**
 * Theme preview page (Phase 7, step 2), opened at ?view=themes.
 *
 * Shows the same sample data in each candidate theme, so the user can choose a direction
 * by looking rather than by naming design terms. Nothing here changes the app's look.
 */

import { useMemo } from 'react'
import { THEME_PRESETS } from '../../lib/themePresets'
import { previewSample } from '../../lib/themeSample'
import { ThemeCard } from './ThemeCard'
import { SketchyFilter } from './sketchyFilter'

/** D3 axes set font-family as an attribute; this lets plot text follow the theme's font instead */
const PLOT_FONT_RULE = '.theme-canvas svg * { font-family: inherit; }'

export function ThemePreview() {
  const sample = useMemo(() => previewSample(), [])

  return (
    <div className="min-h-screen bg-gray-50">
      <style>{PLOT_FONT_RULE}</style>
      <SketchyFilter />
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Plot themes</h1>
            <p className="text-sm text-gray-600">Six directions, same data. Pick a letter.</p>
          </div>
          <nav aria-label="Themes" className="flex flex-wrap gap-2">
            {THEME_PRESETS.map((preset) => (
              <a
                key={preset.id}
                href={`#theme-${preset.id}`}
                className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:border-gray-900 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {preset.letter} · {preset.theme.name}
              </a>
            ))}
            <a
              href="/"
              className="rounded-full bg-gray-900 px-3 py-1 text-sm text-white hover:bg-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Back to pgobi
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-6 py-8">
        <p className="max-w-3xl text-gray-700">
          Each panel shows the same {sample.rows.length} rows: three groups, coloured by group, with{' '}
          {sample.brushed.length} rows of Group C brushed. The plots are drawn by pgobi&apos;s own renderers, so this is how
          they would look. You can also mix: for example, D&apos;s large numbers with B&apos;s colours.
        </p>
        {THEME_PRESETS.map((preset) => (
          <ThemeCard key={preset.id} preset={preset} sample={sample} />
        ))}
      </main>
    </div>
  )
}
