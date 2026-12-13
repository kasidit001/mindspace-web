import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

/** A design token defined as space-separated RGB channels in
 *  ~/assets/css/tailwind.css. Light and dark values live there, so markup that
 *  uses these colors needs no `dark:` variants. */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

/** `bg-<name>` is the fill, `text-<name>-ink` is readable text in that hue. */
const meaning = (name: string) => ({ DEFAULT: token(name), ink: token(`${name}-ink`) })

/* DataCamp sets its whole interface in Studio Feixen Sans (a licensed face). We name it first so a
 * licensed copy dropped into public/fonts/ (see tailwind.css @font-face) takes over with no other
 * change; until then Hanken Grotesk, the closest open match, renders. Sarabun covers Thai. */
const UI_FONT = ['"Feixen Sans"', '"Hanken Grotesk"', '"Sarabun"', 'system-ui', 'sans-serif']
const CODE_FONT = ['"JetBrains Mono"', '"Sarabun"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
const READING_FONT = UI_FONT

export default <Partial<Config>>{
  darkMode: 'class',
  theme: {
    extend: {
      /* The reference's three layouts: desktop from 1200px, tablet from 960px. */
      screens: { tab: '960px', desk: '1200px' },
      /**
       * "Study desk": warm paper, near-black ink, and one typeface for the
       * whole interface. Lesson prose is the exception — long text is set in
       * a reading face. Sarabun covers Thai in both stacks.
       */
      fontFamily: {
        sans: UI_FONT,
        display: UI_FONT,
        mono: CODE_FONT,
        reading: READING_FONT
      },
      fontSize: {
        /* 12px is the floor: nothing in the interface is set smaller. */
        label: ['0.75rem', { lineHeight: '1.4' }],
        ui: ['0.8125rem', { lineHeight: '1.4' }],
        title: ['1.875rem', { lineHeight: '1.12', letterSpacing: '-0.015em' }]
      },
      colors: {
        paper: { DEFAULT: token('paper'), 2: token('paper-2') },
        sheet: token('sheet'),
        card: token('card'),
        raised: token('raised'),
        ink: token('ink'),
        'ink-2': token('ink-2'),
        muted: { DEFAULT: token('muted'), 2: token('muted-2') },
        line: { DEFAULT: token('line'), soft: token('line-soft'), strong: token('line-strong') },
        edge: token('edge'),
        'bar-edge': token('bar-edge'),
        /* Each hue has exactly one meaning. */
        action: meaning('action'), // where you are, and the main thing to do
        done: meaning('done'), // completed or passed
        tutor: meaning('tutor'), // anything the AI tutor says or does
        note: meaning('note'), // hints and asides
        problem: meaning('problem'), // errors and failed checks
        orange: meaning('orange'),
        blue: meaning('blue'),

        /* ------------------------------------------------------------
           Legacy names, still used by pages that have not been moved to
           the tokens above. Delete each one with its last use.
        ------------------------------------------------------------ */
        canvas: { DEFAULT: '#F1EDE4', dark: '#1C1C20' },
        surface: { DEFAULT: '#FAF7F0', dark: '#24242A' },
        divider: { DEFAULT: '#D9D2C4', dark: '#3A3940' },
        accent: {
          50: '#EEF0FF',
          100: '#E0E3FF',
          300: '#A5ADFB',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          900: '#312E81'
        },
        lime: {
          50: '#F7FEE7',
          100: '#ECFCCB',
          300: '#BEF264',
          400: '#A3E635',
          500: '#84CC16',
          600: '#65A30D',
          700: '#4D7C0F',
          900: '#365314'
        },
        ai: {
          50: '#FAF5FF',
          100: '#F3E8FF',
          300: '#D8B4FE',
          400: '#C084FC',
          500: '#A855F7',
          600: '#9333EA',
          700: '#7E22CE',
          900: '#4C1D95'
        },
        critical: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D'
        },
        warning: { 50: '#FFFBEB', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309' },
        info: { 50: '#EFF6FF', 400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8' },
        success: { 50: '#ECFDF5', 400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857' }
      },
      boxShadow: {
        pop: 'inset 0 1px 0 var(--hi-strong), 1.5px 2.5px 0 0 rgb(var(--drop))',
        sheet: 'var(--sheet-shadow)',
        card: 'var(--sheet-shadow)',
        'card-dark': 'var(--sheet-shadow)'
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        out: 'cubic-bezier(0.2, 0.7, 0.2, 1)'
      },
      typography: () => {
        const rgb = (name: string) => `rgb(var(--${name}))`
        // Both the normal and the invert set point at the same tokens, so
        // lesson text follows the theme with or without `prose-invert`.
        const vars = Object.fromEntries(
          Object.entries({
            body: 'ink-2', headings: 'ink', lead: 'ink-2', links: 'action-ink', bold: 'ink',
            counters: 'muted', bullets: 'edge', hr: 'line', quotes: 'ink', 'quote-borders': 'edge',
            captions: 'muted', kbd: 'ink', code: 'ink', 'pre-code': 'ink', 'pre-bg': 'sheet',
            'th-borders': 'edge', 'td-borders': 'line'
          }).flatMap(([key, value]) => [
            [`--tw-prose-${key}`, rgb(value)],
            [`--tw-prose-invert-${key}`, rgb(value)]
          ])
        )
        return {
          DEFAULT: {
            css: {
              ...vars,
              maxWidth: '70ch',
              fontFamily: UI_FONT.join(', '),
              fontSize: '0.90625rem',
              lineHeight: '1.8',
              p: { marginTop: '1.3em', marginBottom: '1.3em' },
              a: {
                fontWeight: '600',
                textDecorationLine: 'underline',
                textDecorationThickness: '1px',
                textUnderlineOffset: '3px'
              },
              'a:hover': { textDecorationThickness: '2px' },
              'h1, h2, h3, h4': { fontFamily: UI_FONT.join(', '), letterSpacing: '-0.01em' },
              h2: { fontSize: '1.45em', fontWeight: '800', lineHeight: '1.25', marginTop: '2.6em', marginBottom: '1em' },
              h3: { fontSize: '1.15em', fontWeight: '800', marginTop: '2.1em', marginBottom: '0.75em' },
              h4: { fontSize: '1em', fontWeight: '700' },
              'ul, ol': { marginTop: '1.3em', marginBottom: '1.3em' },
              li: { marginTop: '0.5em', marginBottom: '0.5em' },
              // A quote is an aside, so it reads as a note stuck in the margin.
              blockquote: {
                fontStyle: 'normal',
                fontWeight: '400',
                quotes: 'none',
                backgroundColor: 'rgb(var(--tutor) / 0.55)',
                border: '1px solid rgb(var(--line-strong))',
                borderRadius: '10px',
                padding: '0.4em 1.3em'
              },
              img: { borderRadius: '8px', border: '1px solid rgb(var(--line))' },
              /* ~/components/mdc/ProsePre owns the code block chrome. */
              pre: {
                marginTop: '0',
                marginBottom: '0',
                backgroundColor: 'transparent',
                padding: '0',
                borderRadius: '0'
              },
              code: { fontFamily: UI_FONT.join(', '), fontWeight: '400', fontSize: '0.92em' },
              'code::before': { content: 'none' },
              'code::after': { content: 'none' },
              table: { fontSize: '0.92em' },
              'thead th': { fontFamily: UI_FONT.join(', '), fontWeight: '700' }
            }
          }
        }
      }
    }
  },
  plugins: [typography]
}
