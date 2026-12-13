/** @see https://nuxt.com/docs/api/configuration/nuxt-config */
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // Nuxt 3 with the Nuxt 4 folder layout (app/ srcDir), so no files move.
  future: { compatibilityVersion: 4 },
  devtools: { enabled: true },
  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'alternate icon' as 'icon', href: '/favicon.ico' },
        // Sarabun loaded directly from Google, not via `fonts:` below —
        // @nuxt/fonts' self-hosting provider only recognizes a hardcoded
        // list of Latin/Cyrillic/Greek/Vietnamese subsets (see module.mjs
        // `subsets` array); it has no notion of a "thai" subset, so it
        // mislabels the Thai-glyph file as "latin" and drops it in a
        // collision with the real latin file (confirmed by inspecting the
        // generated @font-face rules — no `unicode-range` ever covered
        // U+0E00). Fetching Google's own CSS here sidesteps that bug.
        // (Was IBM Plex Sans Thai — switched after real readability
        // feedback: its loopless letterforms read as harder to scan than a
        // looped Thai face at body-text sizes. Sarabun is the standard for
        // long-form/formal Thai reading, so it also addresses the "more
        // formal" half of the same feedback.)
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap' }
      ]
    }
  },
  modules: ['@pinia/nuxt', '@nuxtjs/tailwindcss', '@nuxtjs/mdc', '@nuxt/fonts'],
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css'
  },
  /**
   * Two Latin faces, one job each (see tailwind.config.ts): JetBrains Mono for
   * the interface, Atkinson Hyperlegible Next for lesson prose.
   * `global: true` forces eager injection: without it @nuxt/fonts only
   * provisions a family once it sees a literal `font-family` in compiled CSS,
   * which misses families referenced only through the Tailwind config.
   * Sarabun (Thai) is loaded by the <link> in `app.head` — see above.
   */
  fonts: {
    families: [
      { name: 'Hanken Grotesk', provider: 'google', weights: [400, 500, 600, 700, 800], global: true },
      { name: 'JetBrains Mono', provider: 'google', weights: [400, 500, 600, 700], global: true }
    ]
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:8080',
      // OAuth Web client ID (public by design). Empty = Google button stays a placeholder.
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || ''
    }
  },
  mdc: {
    highlight: {
      theme: {
        default: 'github-light-default',
        dark: 'github-dark-default'
      },
      langs: ['ts', 'typescript', 'js', 'javascript', 'json', 'bash', 'html', 'css', 'vue', 'md', 'java', 'sql',
        // `diagram` fences name a lesson figure (see ~/utils/lessonDiagrams). An empty grammar keeps
        // Shiki from warning that the language is unknown; the fence is never shown as code.
        { name: 'diagram', scopeName: 'source.diagram', patterns: [] } as never
      ]
    }
  }
})
