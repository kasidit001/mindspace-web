<script setup lang="ts">
// Blocking inline script: decides light vs dark before first paint, reading
// a saved choice first and falling back to the OS preference. Runs in
// <head>, synchronously, so there's no flash of the wrong theme on load.
useHead({
  script: [
    {
      key: 'theme-init',
      innerHTML: `(function(){try{var t=localStorage.getItem('mindspace:theme');if(!t){t='dark'}if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})();(function(){var r=document.documentElement;function f(){var w=innerWidth,h=innerHeight,d=w>=1200&&h>=560;r.style.setProperty('--ui-zoom',d?Math.min(1,w/1672,h/920):1);r.dataset.layout=d?'desktop':w>=960&&h>=600?'tablet':'stack'}f();addEventListener('resize',f)})();`,
      tagPosition: 'head'
    }
  ]
})

const { syncFromDom } = useTheme()
const { syncFromStorage, token } = useAuth()
const { loadSiteConfig } = useSiteConfig()
onMounted(async () => {
  syncFromDom()
  // Every page's own useFetch (useCourses, useLesson, ...) already ran in
  // setup() by the time this fires — before syncFromStorage's synchronous
  // hydrate() has restored the auth token from localStorage. A SYSTEM_ADMIN's
  // very first paint of any page would otherwise permanently miss their
  // Authorization header (useFetch doesn't reliably re-trigger just because
  // a `headers` computed re-evaluates). Force one explicit refetch of
  // everything on the page once the real session state is known.
  await syncFromStorage()
  refreshNuxtData()
  loadSiteConfig()
  // The menu depends on who is signed in, so reload it whenever the session changes.
  watch(token, () => loadSiteConfig())
})
</script>

<template>
  <div class="app-root">
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <CommandPalette />
    <TutorPanel />
    <ToastHost />
  </div>
</template>
