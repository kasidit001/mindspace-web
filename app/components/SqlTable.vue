<script setup lang="ts">
defineProps<{ columns: string[]; rows: unknown[][]; caption?: string }>()
const { t } = useLanguage()
const show = (v: unknown) => (v === null || v === undefined ? 'NULL' : String(v))
</script>

<template>
  <div class="not-prose overflow-hidden rounded-lg border border-line bg-raised">
    <p v-if="caption" class="border-b border-line px-3 py-1.5 text-label font-bold text-muted">{{ caption }}</p>
    <div class="scrollbar-thin max-h-64 overflow-auto">
      <table class="w-full border-collapse font-mono text-label">
        <thead>
          <tr>
            <th v-for="c in columns" :key="c" class="sticky top-0 whitespace-nowrap border-b border-line bg-raised px-3 py-1.5 text-left font-bold">{{ c }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in rows" :key="i" class="border-b border-line last:border-0">
            <td v-for="(v, j) in r" :key="j" class="whitespace-nowrap px-3 py-1" :class="{ 'text-muted italic': v === null || v === undefined }">{{ show(v) }}</td>
          </tr>
          <tr v-if="!rows.length"><td :colspan="columns.length || 1" class="px-3 py-2 text-muted">{{ t('lab.zeroRows') }}</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
