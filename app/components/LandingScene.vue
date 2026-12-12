<script setup lang="ts">
import { ArrowRight, MousePointerClick } from '@lucide/vue'
import { buildScene } from '~/utils/landingScene'
import { sceneNote } from '~/utils/landingKnowledge'

// Landing-only hero: an isometric warehouse city. Every object stands for a
// concept from the courses; click one to read what it stands for. The scene
// is built on the client (it is decoration, not content).
const { t, lang } = useLanguage()

const sel = ref<string | null>('site')
const scene = shallowRef<ReturnType<typeof buildScene> | null>(null)
const svgEl = ref<SVGSVGElement | null>(null)

// Cost control. The scene animates continuously, so it runs only while it can
// be seen: paused when scrolled off-screen, when the tab is hidden, and for
// good when the visitor prefers reduced motion. Small screens also skip the
// grain overlays, the most expensive filters to paint.
const inView = ref(true)
const tabVisible = ref(true)
const reducedMotion = ref(false)
const smallScreen = ref(false)
// Animation is switched off: the scene renders as a still image.
const ANIMATE = false
const running = computed(() => ANIMATE && inView.value && tabVisible.value && !reducedMotion.value)
const ground = computed(() => {
  const g = scene.value?.ground ?? []
  return smallScreen.value ? g.filter((p) => !/grain|grass/.test(String(p.flt))) : g
})
watch([running, scene], async () => {
  await nextTick()
  const el = svgEl.value
  if (!el) return
  if (running.value) el.unpauseAnimations()
  else el.pauseAnimations()
}, { flush: 'post' })

let io: IntersectionObserver | null = null
const cleanups: Array<() => void> = []
onMounted(() => {
  scene.value = buildScene((id) => { sel.value = id })

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const small = matchMedia('(max-width: 767px)')
  const syncMedia = () => { reducedMotion.value = motion.matches; smallScreen.value = small.matches }
  syncMedia()
  motion.addEventListener('change', syncMedia)
  small.addEventListener('change', syncMedia)
  cleanups.push(() => { motion.removeEventListener('change', syncMedia); small.removeEventListener('change', syncMedia) })

  const onVisibility = () => { tabVisible.value = !document.hidden }
  document.addEventListener('visibilitychange', onVisibility)
  cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility))

  if (svgEl.value) {
    io = new IntersectionObserver(([entry]) => { inView.value = entry?.isIntersecting ?? true }, { threshold: 0 })
    io.observe(svgEl.value)
  }
})
onBeforeUnmount(() => { io?.disconnect(); cleanups.forEach((fn) => fn()) })

const note = computed(() => (sel.value ? sceneNote(sel.value, lang.value === 'th' ? 'th' : 'en') : null))

// Corner brackets around the selected object.
const brackets = computed<string[]>(() => {
  const sc = scene.value
  const cur = sc?.items.find((i) => i.id === sel.value)
  if (!sc || !cur) return []
  const out: string[] = []
  if (cur.foot) {
    const [gx, gy, w, d] = cur.foot as [number, number, number, number]
    const e = 0.25, q = 0.45, a = gx - e, b = gy - e, c = gx + w + e, f = gy + d + e
    const corner = (x: number, y: number, dx: number, dy: number) => sc.pts([sc.P(x + dx * q, y), sc.P(x, y), sc.P(x, y + dy * q)])
    out.push(corner(a, b, 1, 1), corner(c, b, -1, 1), corner(c, f, -1, -1), corner(a, f, 1, -1))
    return out
  }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (const p of cur.polys) {
    if (p.flt !== 'none') continue
    for (const tok of String(p.pts).split(' ')) {
      const [x, y] = tok.split(',').map(Number) as [number, number]
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  for (const e of cur.els) { x0 = Math.min(x0, e.cx - e.rx); x1 = Math.max(x1, e.cx + e.rx); y0 = Math.min(y0, e.cy - e.ry); y1 = Math.max(y1, e.cy + e.ry) }
  if (x0 > 1e8) return []
  const pd = 5, q = 10
  x0 -= pd; y0 -= pd; x1 += pd; y1 += pd
  const cr = (x: number, y: number, dx: number, dy: number) => `${x + dx * q},${y} ${x},${y} ${x},${y + dy * q}`
  out.push(cr(x0, y0, 1, 1), cr(x1, y0, -1, 1), cr(x1, y1, -1, -1), cr(x0, y1, 1, -1))
  return out
})
</script>

<template>
  <section class="scene-hero mx-auto max-w-[88rem] px-4 pt-6 sm:px-6 sm:pt-10" :aria-label="t('landing.sceneAria')">
    <div class="scene-frame relative overflow-hidden">
      <div class="scene-stage relative h-[300px] sm:h-[420px] lg:h-[660px]">
        <svg ref="svgEl" viewBox="0 0 1360 860" preserveAspectRatio="xMidYMid slice" class="absolute inset-0 h-full w-full" role="img" :aria-label="t('landing.sceneAria')">
          <defs>
<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="grainA" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .2 0 0 0 0 .24 0 0 0 0 .38 0 0 0 1.0 -.52"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="grainB" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="9" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .4 0 0 0 0 .45 0 0 0 0 .6 0 0 0 .7 -.36"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="grassF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="4" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .1 0 0 0 0 .45 0 0 0 0 .3 0 0 0 1.0 -.58"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="tg" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#a6f2cf"/><stop offset=".45" stop-color="#5fcb9c"/><stop offset="1" stop-color="#2c9468"/></radialGradient>
<radialGradient id="tg2" cx=".3" cy=".25" r=".85"><stop offset="0" stop-color="#8fe6bf"/><stop offset="1" stop-color="#3aa879"/></radialGradient>
<radialGradient id="tgd" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#3aa879"/><stop offset="1" stop-color="#1f6f4d"/></radialGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c4" stop-opacity=".85"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#1c2f7a" stop-opacity=".7"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".78"><stop offset=".55" stop-color="#16245e" stop-opacity="0"/><stop offset="1" stop-color="#16245e" stop-opacity=".42"/></radialGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe8fb" stop-opacity=".9"/><stop offset="1" stop-color="#dfe8fb" stop-opacity="0"/></linearGradient>

            <linearGradient v-for="d in scene?.defs ?? []" :id="d.id" :key="d.id" :x1="d.x1" :y1="d.y1" :x2="d.x2" :y2="d.y2"><stop offset="0" :stop-color="d.c0" /><stop offset="1" :stop-color="d.c1" /></linearGradient>
          </defs>
          <rect width="1360" height="860" fill="url(#sky)" />
          <template v-if="scene">
            <polygon v-for="(g, i) in ground" :key="'g' + i" :points="g.pts" :fill="g.fill" :stroke="g.stroke" :stroke-width="g.sw" :stroke-dasharray="g.dash" :filter="g.flt" />
            <g v-for="it in scene.items" :key="it.id" class="obj" @click="sel = it.id">
              <animateTransform v-if="it.sway" attributeName="transform" type="rotate" :values="it.swv" :dur="it.swd" :begin="it.swb" repeatCount="indefinite" />
              <polygon v-for="(p, i) in it.polys" :key="i" :points="p.pts" :fill="p.fill" :stroke="p.stroke" :stroke-width="p.sw" stroke-linejoin="round" :filter="p.flt" />
              <ellipse v-for="(e, i) in it.els" :key="'e' + i" :cx="e.cx" :cy="e.cy" :rx="e.rx" :ry="e.ry" :fill="e.fill" />
            </g>
            <g>
              <g v-for="(a, ai) in scene.actors" :key="'a' + ai" class="obj" :pointer-events="a.pe" @click="a.pick()">
                <animateTransform attributeName="transform" type="translate" :values="a.vals" :dur="a.dur" :begin="a.begin" repeatCount="indefinite" />
                <animate attributeName="opacity" :values="a.op" :keyTimes="a.kt" :dur="a.od" :begin="a.begin" repeatCount="indefinite" />
                <g v-for="(pt, pi) in a.parts" :key="pi">
                  <animateTransform attributeName="transform" type="rotate" :values="pt.rv" :dur="pt.rd" :begin="pt.rb" repeatCount="indefinite" />
                  <polygon v-for="(pp, k) in pt.polys" :key="k" :points="pp.pts" :fill="pp.fill" :stroke="pp.stroke" :stroke-width="pp.sw" stroke-linejoin="round" stroke-linecap="round" :filter="pp.flt" />
                  <ellipse v-for="(pe, k) in pt.els" :key="'pe' + k" :cx="pe.cx" :cy="pe.cy" :rx="pe.rx" :ry="pe.ry" :fill="pe.fill" />
                </g>
              </g>
            </g>
          </template>
          <rect width="1360" height="260" fill="url(#haze)" pointer-events="none" />
          <rect width="1360" height="860" fill="url(#sun)" style="mix-blend-mode: soft-light" pointer-events="none" />
          <rect width="1360" height="860" fill="url(#vig)" pointer-events="none" />
          <polyline v-for="(b, i) in brackets" :key="'b' + i" :points="b" fill="none" stroke="#2f6bff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"><animate attributeName="opacity" values="1;.4;1" dur="1.6s" repeatCount="indefinite" /></polyline>
        </svg>
        <p v-if="!scene" class="absolute inset-0 grid place-items-center font-mono text-xs uppercase tracking-[0.18em] text-muted">…</p>

        <!-- Headline card (desktop overlay) -->
        <div class="hud-card absolute left-6 top-6 hidden w-[27rem] p-6 lg:block">
          <p class="tag">{{ t('home.kicker') }}</p>
          <h1 class="mt-4 text-balance text-[2.6rem] font-extrabold leading-[1.02] tracking-tight">{{ t('home.title') }}</h1>
          <p class="mt-4 text-[0.95rem] leading-relaxed text-ink-2">{{ t('home.body') }}</p>
          <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <NuxtLink to="/practice" class="btn btn-primary btn-lg">{{ t('home.ctaPrimary') }}<ArrowRight :size="18" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
            <NuxtLink to="/courses" class="link-quiet text-sm font-semibold">{{ t('home.ctaSecondary') }}</NuxtLink>
          </div>
        </div>


        <!-- What the selected object stands for (desktop overlay) -->
        <aside class="hud-card absolute right-6 top-6 hidden w-[21rem] p-5 lg:block" aria-live="polite">
          <template v-if="note">
            <p class="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{{ note.sub }}</p>
            <h2 class="mt-1 text-2xl font-extrabold leading-tight tracking-tight">{{ note.title }}</h2>
            <p class="mt-3 border-t-2 border-ink pt-3 text-sm font-bold">{{ note.head }}</p>
            <p class="mt-1.5 text-sm leading-relaxed text-ink-2">{{ note.info }}</p>
            <p class="mt-3 font-mono text-xs text-muted">→ {{ note.tip }}</p>
          </template>
          <p class="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted"><MousePointerClick :size="14" :stroke-width="2.25" aria-hidden="true" />{{ t('landing.sceneHint') }}</p>
        </aside>
      </div>
    </div>

    <!-- Below lg the cards sit under the scene instead of covering it -->
    <div class="mt-6 grid gap-5 lg:hidden">
      <div class="hud-card p-5">
        <p class="tag">{{ t('home.kicker') }}</p>
        <h1 class="mt-4 text-balance text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl">{{ t('home.title') }}</h1>
        <p class="mt-4 leading-relaxed text-ink-2">{{ t('home.body') }}</p>
        <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <NuxtLink to="/practice" class="btn btn-primary btn-lg">{{ t('home.ctaPrimary') }}<ArrowRight :size="18" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
          <NuxtLink to="/courses" class="link-quiet text-sm font-semibold">{{ t('home.ctaSecondary') }}</NuxtLink>
        </div>
      </div>
      <aside class="hud-card p-5" aria-live="polite">
        <template v-if="note">
          <p class="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{{ note.sub }}</p>
          <h2 class="mt-1 text-xl font-extrabold leading-tight tracking-tight">{{ note.title }}</h2>
          <p class="mt-3 text-sm font-bold">{{ note.head }}</p>
          <p class="mt-1.5 text-sm leading-relaxed text-ink-2">{{ note.info }}</p>
          <p class="mt-3 font-mono text-xs text-muted">→ {{ note.tip }}</p>
        </template>
        <p class="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted"><MousePointerClick :size="14" :stroke-width="2.25" aria-hidden="true" />{{ t('landing.sceneHint') }}</p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.scene-frame { border: 2px solid rgb(var(--ink)); box-shadow: 10px 10px 0 rgb(var(--rust, 196 84 40)); background: #eef2fb; }
.hud-card { background: rgb(var(--paper)); color: rgb(var(--ink)); border: 2px solid rgb(var(--ink)); box-shadow: 5px 5px 0 rgb(var(--ink)); }
.obj { cursor: pointer; }
.obj:hover { filter: brightness(1.06); }
.tag { display: inline-block; border: 2px solid rgb(var(--ink)); padding: 0.25rem 0.6rem; font-family: ui-monospace, monospace; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
.link-quiet { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; text-decoration-color: rgb(var(--line-strong)); }
.link-quiet:hover { text-decoration-color: rgb(var(--rust, 196 84 40)); }

/* Dark theme: hairline rounded panels, like the rest of the landing. */
.dark .scene-hero .scene-frame { border: 1px solid rgb(var(--line-strong)); border-radius: 14px; box-shadow: 0 24px 60px -30px rgb(var(--rust, 234 106 79) / 0.5); }
.dark .scene-hero .hud-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line-strong)); border-radius: 12px; box-shadow: none; }
.dark .scene-hero .tag { border: 1px solid rgb(var(--line-strong)); border-radius: 6px; }
</style>
