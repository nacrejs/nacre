<script setup>
// Custom theme layout wrapping VitePress's DefaultTheme.
// Adds:
// - A thin iridescent reading progress bar + subtle ambient glow on doc pages
// - A segmented iOS / Android / macOS switcher pinned at the top of the sidebar
// - A structured editorial breadcrumb + native-class badge above every doc H1
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import DefaultTheme from 'vitepress/theme';
import { useData, useRoute } from 'vitepress';

const { Layout } = DefaultTheme;
const { site, frontmatter, lang } = useData();
const route = useRoute();

const PLATFORMS = [
  { id: 'ios', label: 'iOS' },
  { id: 'android', label: 'Android' },
  { id: 'macos', label: 'macOS' },
];

const isHome = computed(() => frontmatter.value.layout === 'home');
const isZh = computed(() => lang.value.startsWith('zh'));

const currentPlatform = computed(() => {
  const m = /\/(ios|android|macos)\/$/.exec(site.value.base);
  return m ? m[1] : null;
});

const rootBase = computed(() => site.value.base.replace(/(ios|android|macos)\/$/, ''));
const isApi = computed(() => /\/api(\/|$)/.test(route.path));

const sectionLabel = computed(() => {
  if (isApi.value) return isZh.value ? 'API 参考' : 'API Reference';
  return isZh.value ? '开发指南' : 'Guides';
});

const platformLabel = computed(() => {
  const found = PLATFORMS.find((p) => p.id === currentPlatform.value);
  return found ? found.label : '';
});

function platformHref(id) {
  const section = isApi.value ? 'api/' : 'guides/';
  return `${rootBase.value}${id}/${isZh.value ? 'zh/' : ''}${section}`;
}

function sectionHref() {
  if (!currentPlatform.value) return rootBase.value;
  return platformHref(currentPlatform.value);
}

// Smooth reading progress bar for doc pages
const progress = ref(0);
function onScroll() {
  const el = document.documentElement;
  const max = el.scrollHeight - el.clientHeight;
  progress.value = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
}

onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
});
</script>

<template>
  <Layout>
    <template #layout-top>
      <div v-if="!isHome" class="nd-progress" aria-hidden="true">
        <span :style="{ transform: `scaleX(${progress})` }" />
      </div>
      <div v-if="!isHome" class="nd-ambient" aria-hidden="true" />
    </template>

    <template #sidebar-nav-before>
      <div v-if="currentPlatform" class="nd-plat-box">
        <div class="nd-plat-label">{{ isZh ? '平台' : 'Platform' }}</div>
        <div class="nd-plat-switch" role="navigation" :aria-label="isZh ? '切换平台' : 'Switch platform'">
          <a
            v-for="p in PLATFORMS"
            :key="p.id"
            :href="platformHref(p.id)"
            target="_self"
            class="nd-plat-item"
            :class="{ active: p.id === currentPlatform }"
            :aria-current="p.id === currentPlatform ? 'page' : undefined"
          >{{ p.label }}</a>
        </div>
      </div>
    </template>

    <template #doc-before>
      <div v-if="!isHome && currentPlatform" class="nd-meta">
        <a class="nd-crumb" :href="sectionHref()" target="_self">
          <i class="nd-crumb-dot" aria-hidden="true" />
          <span>{{ platformLabel }}</span>
          <span class="nd-crumb-sep" aria-hidden="true">/</span>
          <span>{{ sectionLabel }}</span>
        </a>
        <span v-if="frontmatter.native" class="nd-native-pill">
          <span class="nd-native-k">{{ isZh ? '原生类' : 'Native' }}</span>
          <code>{{ frontmatter.native }}</code>
        </span>
      </div>
    </template>
  </Layout>
</template>

<style scoped>
/* Reading progress bar */
.nd-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  z-index: 60;
  pointer-events: none;
}
.nd-progress span {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: 0 50%;
  background: linear-gradient(90deg, #6366f1, #0ea5e9 40%, #10b981 72%, #ec4899);
}

/* Soft ambient mother-of-pearl wash at the top of doc pages */
.nd-ambient {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 360px;
  z-index: 0;
  pointer-events: none;
  opacity: 0.55;
  background:
    radial-gradient(45% 80% at 22% -20%, rgba(99, 102, 241, 0.14), transparent 70%),
    radial-gradient(40% 70% at 78% -15%, rgba(14, 165, 233, 0.12), transparent 70%),
    radial-gradient(35% 60% at 52% -25%, rgba(236, 72, 153, 0.08), transparent 70%);
}
:global(.dark) .nd-ambient {
  opacity: 0.85;
  background:
    radial-gradient(45% 85% at 22% -20%, rgba(99, 102, 241, 0.22), transparent 70%),
    radial-gradient(40% 75% at 78% -15%, rgba(14, 165, 233, 0.16), transparent 70%),
    radial-gradient(35% 60% at 52% -25%, rgba(236, 72, 153, 0.11), transparent 70%);
}

/* Sidebar platform switcher */
.nd-plat-box {
  margin: 4px 0 18px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--vp-c-gutter);
}
.nd-plat-label {
  font: 600 11px var(--vp-font-family-mono);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-3);
  margin-bottom: 8px;
}
.nd-plat-switch {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  border-radius: 11px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-gutter);
}
.nd-plat-item {
  display: block;
  text-align: center;
  padding: 6px 4px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.18s, background 0.18s, box-shadow 0.18s;
}
.nd-plat-item:hover {
  color: var(--vp-c-text-1);
}
.nd-plat-item.active {
  color: var(--vp-c-text-1);
  font-weight: 600;
  background: var(--vp-c-bg-elv);
  box-shadow: 0 1px 3px rgba(15, 17, 30, 0.08), 0 0 0 1px var(--vp-c-divider);
}
:global(.dark) .nd-plat-item.active {
  background: #1c2035;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(129, 140, 248, 0.35);
}

/* Doc header breadcrumb & native class badge */
.nd-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}
.nd-crumb {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font: 500 12.5px var(--vp-font-family-mono);
  color: var(--vp-c-brand-1);
  text-decoration: none;
  letter-spacing: 0.01em;
}
.nd-crumb:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.nd-crumb-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1, #0ea5e9 55%, #ec4899);
}
.nd-crumb-sep {
  color: var(--vp-c-text-3);
}
.nd-native-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px 3px 8px;
  border-radius: 99px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-gutter);
  font-size: 12px;
}
.nd-native-k {
  font-size: 11px;
  font-weight: 600;
  color: var(--vp-c-text-3);
}
.nd-native-pill code {
  font: 600 12px var(--vp-font-family-mono);
  color: var(--vp-c-text-1);
  background: none;
  padding: 0;
}
</style>
