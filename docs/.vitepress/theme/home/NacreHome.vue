<script setup>
// The site home page. Both the Chinese and English index.md contain only this component; the
// copy is in copy.mjs
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { withBase } from 'vitepress';
import copy, { caps, commands } from './copy.mjs';
import { data as stats } from './stats.data.mjs';
import RuntimeLayers from './RuntimeLayers.vue';
import HeroCode from './HeroCode.vue';

const props = defineProps({ lang: { type: String, default: 'en' } });
const t = computed(() => copy[props.lang] ?? copy.en);
// The iOS, Android and macOS docs are separate sites under /ios/, /android/ and /macos/, each with
// Chinese under zh/. Links to them load that site (target="_self"), so this page's router doesn't
// look for them
const site = (platform, path) => withBase(`/${platform}/${props.lang === 'zh' ? 'zh/' : ''}${path}`);
// Footer links: 'ios:…' / 'android:…' / 'macos:…' are on a platform site; the rest are off-site
const link = (p) => {
  const m = /^(ios|android|macos):(.*)$/.exec(p);
  return m ? site(m[1], m[2]) : p;
};
const PLATFORMS = [['ios', 'iOS'], ['android', 'Android'], ['macos', 'macOS']];
// The platform shown by the hero editor, the capability map and the commands; one choice for all
const platform = ref('ios');

const statList = computed(() => [stats.classes, stats.members, stats.guides, stats.capabilities].map((n, i) => ({ n, label: t.value.stats[i] })));
const shown = ref(statList.value.map((s) => s.n));

const copied = ref('');
function copyText(key, text) {
  navigator.clipboard?.writeText(text).catch(() => {});
  copied.value = key;
  setTimeout(() => (copied.value = ''), 1200);
}

const root = ref(null);
let ios = [];
onMounted(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = root.value.querySelectorAll('.reveal');
  if (reduce) { items.forEach((n) => n.classList.add('in')); return; }
  // Fade in once on entering the viewport, staggered slightly within a group
  const rio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const sib = [...e.target.parentElement.children].filter((n) => n.classList.contains('reveal'));
    e.target.style.transitionDelay = Math.min(sib.indexOf(e.target), 8) * 60 + 'ms';
    e.target.classList.add('in');
    rio.unobserve(e.target);
  }), { threshold: 0.12 });
  items.forEach((n) => rio.observe(n));
  // Numbers count up from 0
  shown.value = statList.value.map(() => 0);
  const sio = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    sio.disconnect();
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 1400);
      shown.value = statList.value.map((s) => Math.round(s.n * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.4 });
  sio.observe(root.value.querySelector('.stats'));
  ios = [rio, sio];
});
onBeforeUnmount(() => ios.forEach((o) => o.disconnect()));
</script>

<template>
  <div class="nh" ref="root">
    <!-- Gradients and logo shared by the whole page -->
    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <defs>
        <!-- The moving pearl in RuntimeLayers.vue -->
        <linearGradient id="nh-pearl-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#c7d2fe" /><stop offset=".35" stop-color="#bae6fd" /><stop offset=".6" stop-color="#a7f3d0" /><stop offset=".85" stop-color="#fbcfe8" /><stop offset="1" stop-color="#c7d2fe" />
          <animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="10s" repeatCount="indefinite" />
        </linearGradient>
        <!-- The color under the logo: an indigo base with three soft blobs of sky blue,
             emerald and pink. The same set as docs/public/logo.svg -->
        <radialGradient id="nh-blob-sky"><stop offset="0" stop-color="#0ea5e9" /><stop offset="1" stop-color="#0ea5e9" stop-opacity="0" /></radialGradient>
        <radialGradient id="nh-blob-green"><stop offset="0" stop-color="#10b981" /><stop offset="1" stop-color="#10b981" stop-opacity="0" /></radialGradient>
        <radialGradient id="nh-blob-pink"><stop offset="0" stop-color="#ec4899" /><stop offset="1" stop-color="#ec4899" stop-opacity="0" /></radialGradient>
        <radialGradient id="nh-sheen" cx=".42" cy=".4" r=".45">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".9" /><stop offset=".55" stop-color="#ffffff" stop-opacity=".3" /><stop offset="1" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
        <mask id="nh-logo-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect width="120" height="120" fill="#000000" />
          <g fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M38 20 Q24 20 24 36 L24 48 Q24 60 13 60 Q24 60 24 72 L24 84 Q24 100 38 100" />
            <path d="M82 20 Q96 20 96 36 L96 48 Q96 60 107 60 Q96 60 96 72 L96 84 Q96 100 82 100" />
          </g>
          <circle cx="60" cy="60" r="21" fill="#ffffff" />
        </mask>
        <symbol id="nh-logo" viewBox="0 0 120 120">
          <g mask="url(#nh-logo-mask)">
            <rect width="120" height="120" fill="#6366f1" />
            <circle cx="104" cy="16" r="78" fill="url(#nh-blob-sky)" />
            <circle cx="14" cy="108" r="80" fill="url(#nh-blob-green)" />
            <circle cx="114" cy="112" r="70" fill="url(#nh-blob-pink)" />
          </g>
          <circle cx="60" cy="60" r="21" fill="url(#nh-sheen)" />
        </symbol>
      </defs>
    </svg>

    <!-- 1 Above the fold: the pitch on the left, the code and its result on the right -->
    <header class="hero">
      <div class="hero-bg" aria-hidden="true" />
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <span class="badge"><i />{{ t.hero.badge }}</span>
          <p class="motto">{{ t.hero.motto }}<strong>{{ t.hero.mottoAccent }}</strong></p>
          <h1>{{ t.hero.title1 }}<br />{{ t.hero.title2 }}<span class="iris-text">{{ t.hero.titleSheen }}</span></h1>
          <p class="lead">{{ t.hero.lead }}</p>
          <div class="cta">
            <a class="btn primary" href="#start">{{ t.hero.start }}<span aria-hidden="true">→</span></a>
            <a class="btn ghost" href="https://github.com/nacrejs/nacre" target="_blank" rel="noopener">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
              {{ t.hero.github }}
            </a>
          </div>
          <p class="docs-links">
            <span>{{ t.hero.docs }}</span>
            <a v-for="[id, name] in PLATFORMS" :key="id" :href="site(id, 'guides/')" target="_self">{{ name }}</a>
          </p>
        </div>
        <HeroCode v-model:platform="platform" :label="t.hero.preview" :hint="t.hero.tapHint" :tree-label="t.hero.nativeTree" />
      </div>
    </header>

    <!-- 2 Why: a bento grid on a dark band -->
    <section class="band ink">
      <div class="ink-glow" aria-hidden="true" />
      <div class="wrap">
        <div class="head">
          <div class="eyebrow reveal">{{ t.pillars.eyebrow }}</div>
          <h2 class="reveal">{{ t.pillars.title }}</h2>
          <p class="sub reveal">{{ t.pillars.sub }}</p>
        </div>
        <div class="bento">
          <article class="card c-native reveal">
            <span class="tag">{{ t.pillars.items[0].tag }}</span>
            <h3>{{ t.pillars.items[0].title }}</h3>
            <p>{{ t.pillars.items[0].text }}</p>
            <div class="code-rows">
              <div class="code-row"><span class="plat-tag">iOS</span><code><span class="k">const</span> view = <span class="k">new</span> <span class="ty">UIView</span>(); view.backgroundColor = <span class="ty">UIColor</span>.systemTealColor;</code></div>
              <div class="code-row"><span class="plat-tag">Android</span><code><span class="k">const</span> text = <span class="k">new</span> <span class="ty">TextView</span>(activity); text.setTextSize(<span class="n">2</span>, <span class="n">17</span>);</code></div>
              <div class="code-row"><span class="plat-tag">macOS</span><code><span class="k">const</span> button = <span class="k">new</span> <span class="ty">NSButton</span>(); button.title = <span class="s">'Save'</span>;</code></div>
            </div>
          </article>
          <article class="card c-web reveal">
            <span class="tag">{{ t.pillars.items[1].tag }}</span>
            <h3>{{ t.pillars.items[1].title }}</h3>
            <p>{{ t.pillars.items[1].text }}</p>
            <div class="chips"><code v-for="w in ['fetch', 'URL', 'WebSocket', 'TextEncoder', 'Intl', 'crypto', 'performance', 'AbortController']" :key="w">{{ w }}</code></div>
            <pre class="mini-code"><span class="k">const</span> res = <span class="k">await</span> fetch(<span class="s">'https://api.example.com/me'</span>);
label.text = (<span class="k">await</span> res.json()).name;</pre>
          </article>
          <article class="card c-types reveal">
            <span class="tag">{{ t.pillars.items[2].tag }}</span>
            <h3>{{ t.pillars.items[2].title }}</h3>
            <p>{{ t.pillars.items[2].text }}</p>
            <pre class="ts">button.<span class="err">titel</span> = <span class="s">'Save'</span>;<span class="hint">Property 'titel' does not exist on type 'UIButton'.</span></pre>
            <div class="ac-pop" aria-hidden="true">
              <div class="ac-item on"><b>title</b><span>string</span></div>
              <div class="ac-item"><b>tintColor</b><span>UIColor</span></div>
              <div class="ac-item"><b>isEnabled</b><span>boolean</span></div>
            </div>
          </article>
          <article class="card c-arch reveal">
            <div class="arch-left">
              <span class="tag">04 · {{ t.runtime.eyebrow }}</span>
              <h3>{{ t.rule.title }}</h3>
              <p>{{ t.rule.text }}</p>
              <ol class="rule-list">
                <li v-for="(r, i) in t.rule.items" :key="i"><b>{{ r[0] }}</b><span>{{ r[1] }}</span></li>
              </ol>
            </div>
            <div class="arch-right">
              <RuntimeLayers :t="t.runtime" />
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- 3 Capability map -->
    <section class="band">
      <div class="wrap">
        <div class="head row">
          <div>
            <div class="eyebrow reveal">{{ t.caps.eyebrow }}</div>
            <h2 class="reveal">{{ t.caps.title }}</h2>
            <p class="sub reveal">{{ t.caps.sub[platform] }}</p>
          </div>
          <div class="switch reveal" role="tablist">
            <button v-for="[id, name] in PLATFORMS" :key="id" type="button" role="tab" :aria-selected="platform === id" :class="{ on: platform === id }" @click="platform = id">{{ name }}</button>
          </div>
        </div>
        <div class="cap-group">
          <div class="cap-head"><h3>{{ t.caps.core }}</h3><span>{{ t.caps.coreNote }}</span></div>
          <div class="caps">
            <a v-for="c in caps[platform].core" :key="platform + c.link + c.en" class="cap" :href="site(platform, c.link)" target="_self">
              <b>{{ c[lang] ?? c.en }}</b><code>{{ lang === 'zh' && c.zhApi ? c.zhApi : c.api }}</code><span class="arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        <div v-if="caps[platform].pkgs.length" class="cap-group">
          <div class="cap-head"><h3>{{ t.caps.pkgs }}</h3><span>{{ t.caps.pkgsNote }}</span></div>
          <div class="caps">
            <a v-for="c in caps[platform].pkgs" :key="c.link" class="cap pkg" :href="site(platform, c.link)" target="_self">
              <b>{{ c[lang] ?? c.en }}</b><code>{{ c.api }}</code><span class="arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- 5 Numbers: the docs, the tests and one measured performance run, on a dark band -->
    <section class="band ink">
      <div class="ink-glow alt" aria-hidden="true" />
      <div class="wrap">
        <div class="head">
          <div class="eyebrow reveal">{{ t.proof.eyebrow }}</div>
          <h2 class="reveal">{{ t.proof.title }}</h2>
          <p class="sub reveal">{{ t.proof.sub }}</p>
        </div>
        <div class="stats">
          <div v-for="(s, i) in statList" :key="i" class="stat reveal"><b>{{ shown[i].toLocaleString('en-US') }}</b><span>{{ s.label }}</span></div>
        </div>
        <div class="perf-head reveal"><span class="eyebrow">{{ t.perf.eyebrow }}</span><h3>{{ t.perf.title }}</h3></div>
        <div class="perf">
          <div v-for="(p, i) in t.perf.items" :key="i" class="perf-item reveal"><b>{{ p[0] }}</b><span>{{ p[1] }}</span></div>
        </div>
        <p class="perf-note reveal">{{ t.perf.note }}</p>
      </div>
    </section>

    <!-- 6 Get started: one terminal -->
    <section id="start" class="band">
      <div class="wrap">
        <div class="head row">
          <div>
            <div class="eyebrow reveal">{{ t.start.eyebrow }}</div>
            <h2 class="reveal">{{ t.start.title }}</h2>
            <p class="sub reveal">{{ t.start.sub }}</p>
          </div>
          <div class="switch reveal" role="tablist">
            <button v-for="[id, name] in PLATFORMS" :key="id" type="button" role="tab" :aria-selected="platform === id" :class="{ on: platform === id }" @click="platform = id">{{ name }}</button>
          </div>
        </div>
        <div class="term reveal">
          <div class="term-bar"><i /><i /><i /><em>~/projects</em></div>
          <div v-for="(s, i) in t.start.steps[platform]" :key="platform + i" class="term-step">
            <div class="term-note"><span class="no">{{ i + 1 }}</span><b>{{ s[0] }}</b><span>{{ s[1] }}</span></div>
            <div class="term-line">
              <code>{{ commands[platform][i] }}</code>
              <button type="button" class="copy" @click="copyText(platform + i, commands[platform][i])">{{ copied === platform + i ? t.start.copied : t.start.copy }}</button>
            </div>
          </div>
        </div>
        <p class="more reveal"><a :href="site(platform, 'guides/your-own-app')" target="_self">{{ t.start.guide }} →</a></p>

        <div class="end reveal">
          <svg width="56" height="56" aria-hidden="true"><use href="#nh-logo" /></svg>
          <div class="end-text">
            <h2>{{ t.end.title }}</h2>
            <p>{{ t.end.sub }}</p>
          </div>
          <div class="end-cta">
            <a v-for="[id] in PLATFORMS" :key="id" class="btn" :class="id === platform ? 'primary' : 'ghost'" :href="site(id, 'guides/your-own-app')" target="_self">{{ t.hero[id] }}</a>
          </div>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="foot">
      <div class="wrap">
        <div class="foot-cols">
          <div class="foot-brand">
            <svg width="28" height="28" aria-hidden="true"><use href="#nh-logo" /></svg>
            <b>Nacre</b>
          </div>
          <div v-for="c in t.footer.cols" :key="c.title" class="foot-col">
            <h4>{{ c.title }}</h4>
            <a v-for="l in c.links" :key="l[1]" :href="link(l[1])" :target="l[1].startsWith('http') ? '_blank' : '_self'" :rel="l[1].startsWith('http') ? 'noopener' : undefined">{{ l[0] }}</a>
          </div>
        </div>
        <p class="foot-note">{{ t.footer.note }}</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.nh { --iris: linear-gradient(100deg, #6366f1, #0ea5e9 35%, #10b981 65%, #ec4899); color: var(--vp-c-text-1); overflow-x: clip; }
.wrap { max-width: 1160px; margin: 0 auto; padding: 0 28px; }
/* The demo shows an editor and two phones side by side, so it gets more width */
.wrap.wide { max-width: 1320px; }

/* —— Shared pieces —— */
.iris-text { background: var(--iris); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: nh-slide 10s linear infinite; }
@keyframes nh-slide { to { background-position: -200% 0; } }
.btn { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 20px; border-radius: 12px; font-size: 15px; font-weight: 600; text-decoration: none; transition: transform .2s, box-shadow .2s, background .2s, border-color .2s; }
.btn.primary { color: #fff; background: linear-gradient(135deg, #4f46e5, #0284c7); box-shadow: 0 8px 24px -8px rgba(79, 70, 229, .6), inset 0 1px 0 rgba(255, 255, 255, .2); }
.btn.primary:hover { transform: translateY(-1px); box-shadow: 0 12px 28px -8px rgba(79, 70, 229, .7), inset 0 1px 0 rgba(255, 255, 255, .2); }
.btn.ghost { color: var(--vp-c-text-1); background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); }
.btn.ghost:hover { border-color: var(--vp-c-text-3); }

.band { position: relative; padding: 112px 0; }
.band.alt { background: var(--vp-c-bg-alt); }
.head { position: relative; max-width: 720px; margin-bottom: 48px; }
.head.row { max-width: none; display: flex; align-items: flex-end; justify-content: space-between; gap: 32px; }
.head.row > div:first-child { max-width: 720px; }
.eyebrow { display: inline-flex; align-items: center; gap: 8px; font: 500 12.5px var(--vp-font-family-mono); letter-spacing: .04em; text-transform: uppercase; color: var(--vp-c-brand-1); }
.eyebrow::before { content: ''; width: 18px; height: 2px; border-radius: 2px; background: var(--iris); }
h2 { font-size: 46px; line-height: 1.08; letter-spacing: -0.035em; margin: 14px 0 0; font-weight: 750; border: 0; padding: 0; }
.sub { color: var(--vp-c-text-2); font-size: 18px; margin: 16px 0 0; line-height: 1.55; }

.reveal { opacity: 0; transform: translateY(16px); transition: opacity .7s ease, transform .7s cubic-bezier(.2, .8, .2, 1); }
.reveal.in { opacity: 1; transform: none; }

/* —— 1 Hero —— */
.hero { position: relative; padding: 72px 0 96px; }
.hero-bg { position: absolute; inset: 0; z-index: 0; pointer-events: none;
  background-image: linear-gradient(var(--vp-c-gutter) 1px, transparent 1px), linear-gradient(90deg, var(--vp-c-gutter) 1px, transparent 1px);
  background-size: 56px 56px; mask-image: radial-gradient(70% 60% at 70% 30%, #000 20%, transparent 75%); -webkit-mask-image: radial-gradient(70% 60% at 70% 30%, #000 20%, transparent 75%); opacity: .7; }
.hero-grid { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: 56px; align-items: center; }
.hero-copy { min-width: 0; }
.badge { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px 5px 10px; border-radius: 99px; font: 500 12.5px var(--vp-font-family-mono); color: var(--vp-c-text-2); background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); }
.badge i { width: 8px; height: 8px; border-radius: 50%; background: var(--iris); box-shadow: 0 0 0 3px var(--vp-c-brand-soft); }
.motto { margin: 18px 0 0; font: 500 13.5px var(--vp-font-family-mono); color: var(--vp-c-text-2); letter-spacing: -0.01em; }
.motto strong { color: var(--vp-c-brand-1); font-weight: 700; }
h1 { font-size: 66px; line-height: 1.03; letter-spacing: -0.045em; margin: 14px 0 0; font-weight: 800; }
.lead { font-size: 19px; color: var(--vp-c-text-2); max-width: 520px; margin: 24px 0 0; line-height: 1.6; }
.cta { display: flex; gap: 12px; margin-top: 36px; flex-wrap: wrap; }
.docs-links { display: flex; align-items: center; gap: 6px; margin: 28px 0 0; font-size: 14px; color: var(--vp-c-text-3); }
.docs-links span { margin-right: 6px; }
.docs-links a { padding: 3px 10px; border-radius: 8px; color: var(--vp-c-text-1); text-decoration: none; background: var(--vp-c-bg-soft); border: 1px solid var(--vp-c-gutter); transition: border-color .2s, color .2s; }
.docs-links a:hover { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); }

/* —— Dark bands. They stay dark in both modes, so the theme variables are redefined for what's
   inside —— */
.band.ink { overflow: hidden; background: #090a12; color: #eceef6;
  --vp-c-text-1: #eceef6; --vp-c-text-2: #a3a8bd; --vp-c-text-3: #737992;
  --vp-c-bg: #11131f; --vp-c-bg-soft: #171a2b; --vp-c-bg-alt: rgba(255, 255, 255, .03);
  --vp-c-divider: rgba(255, 255, 255, .1); --vp-c-gutter: rgba(255, 255, 255, .08); --vp-c-brand-1: #a5b4fc; }
.ink-glow { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(50% 40% at 15% 0%, rgba(99, 102, 241, .28), transparent 70%), radial-gradient(40% 35% at 90% 10%, rgba(14, 165, 233, .18), transparent 70%); }
.ink-glow.alt { background: radial-gradient(45% 50% at 85% 100%, rgba(236, 72, 153, .18), transparent 70%), radial-gradient(45% 45% at 10% 100%, rgba(16, 185, 129, .16), transparent 70%); }
.ink .wrap { position: relative; }

/* —— 2 Bento (on dark ink band) —— */
.bento { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 16px; }
.card { position: relative; min-width: 0; padding: 28px; border-radius: 22px; background: rgba(255, 255, 255, .035); border: 1px solid var(--vp-c-divider); display: flex; flex-direction: column; transition: border-color .25s, transform .25s, opacity .7s ease; }
.card:hover { border-color: rgba(165, 180, 252, .35); }
.c-native { grid-column: span 6; }
.c-web { grid-column: span 3; }
.c-types { grid-column: span 3; }
.c-arch { grid-column: span 6; display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.15fr); gap: 36px; align-items: center;
  background: linear-gradient(#11131f, #11131f) padding-box, linear-gradient(100deg, rgba(99, 102, 241, .65), rgba(14, 165, 233, .55), rgba(16, 185, 129, .55), rgba(236, 72, 153, .65)) border-box; border: 1px solid transparent; }
.tag { font: 500 12px var(--vp-font-family-mono); color: var(--vp-c-text-3); }
.card h3 { font-size: 22px; line-height: 1.25; letter-spacing: -0.02em; margin: 10px 0 8px; font-weight: 700; }
.card p { margin: 0; color: var(--vp-c-text-2); font-size: 15px; line-height: 1.6; }
.code-rows { display: flex; flex-direction: column; gap: 8px; margin-top: 22px; }
.code-row { display: flex; align-items: center; gap: 14px; padding: 12px 16px; border-radius: 12px; background: #0d0f18; border: 1px solid var(--vp-c-gutter); overflow-x: auto; }
.plat-tag { flex: none; width: 64px; text-align: center; padding: 3px 0; border-radius: 7px; font: 600 11.5px var(--vp-font-family-mono); color: #a5b4fc; background: rgba(99, 102, 241, .16); }
.code-row code { font: 13px/1.6 var(--vp-font-family-mono); color: #e6e8f2; white-space: nowrap; background: none; padding: 0; }
.card pre { margin: 0; background: #0d0f18; border: 1px solid var(--vp-c-gutter); border-radius: 12px; padding: 14px 16px; font: 12.5px/1.7 var(--vp-font-family-mono); color: #e6e8f2; overflow-x: auto; white-space: pre; }
.card .c { color: #636982; }
.card .k { color: #c4a7ff; } .card .ty { color: #6ee7f9; } .card .s { color: #fda4af; } .card .n { color: #fcd34d; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 20px; }
.chips code { font: 12px var(--vp-font-family-mono); padding: 5px 9px; border-radius: 8px; background: rgba(255, 255, 255, .05); border: 1px solid var(--vp-c-gutter); color: #d6d9e8; }
.mini-code { margin-top: 16px !important; }
.ts { margin-top: 20px !important; white-space: pre-wrap !important; }
.err { text-decoration: underline wavy #fb7185; text-underline-offset: 4px; }
.hint { display: block; margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--vp-c-divider); font-size: 11.5px; line-height: 1.5; color: #fb7185; white-space: normal; }
.ac-pop { margin-top: 10px; border-radius: 10px; background: #141827; border: 1px solid rgba(129, 140, 248, .28); overflow: hidden; font: 12px var(--vp-font-family-mono); }
.ac-item { display: flex; justify-content: space-between; padding: 7px 12px; color: #9ba1b8; }
.ac-item b { font-weight: 600; color: #d6d9e8; }
.ac-item.on { background: rgba(99, 102, 241, .2); color: #c7d2fe; }
.ac-item.on b { color: #fff; }
.arch-left { min-width: 0; }
.arch-right { min-width: 0; }
.arch-right :deep(.rt) { grid-template-columns: 1fr; gap: 18px; }
.arch-right :deep(ol) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 18px; }
.arch-right :deep(li) { padding: 0 0 0 32px; font-size: 13px; }
.arch-right :deep(li b) { font-size: 13.5px; }
.rule-list { display: grid; grid-template-columns: 1fr; gap: 10px; list-style: none; margin: 22px 0 0; padding: 0; counter-reset: r; }
.rule-list li { display: grid; grid-template-columns: 28px 1fr; column-gap: 10px; padding: 12px 14px; border-radius: 12px; background: rgba(255, 255, 255, .035); border: 1px solid var(--vp-c-gutter); }
.rule-list li::before { counter-increment: r; content: '0' counter(r); grid-row: span 2; font: 600 12px var(--vp-font-family-mono); color: var(--vp-c-brand-1); padding-top: 2px; }
.rule-list b { display: block; font-size: 14.5px; }
.rule-list span { display: block; margin-top: 2px; font-size: 13px; line-height: 1.5; color: var(--vp-c-text-2); }

/* —— Platform switch —— */
.switch { flex: none; display: flex; gap: 2px; padding: 4px; border-radius: 12px; background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); }
.switch button { padding: 7px 16px; border-radius: 9px; font-size: 14px; font-weight: 500; color: var(--vp-c-text-2); cursor: pointer; transition: background .2s, color .2s; }
.switch button:hover { color: var(--vp-c-text-1); }
.switch button.on { background: var(--vp-c-text-1); color: var(--vp-c-bg); }

/* —— 4 Capabilities: a ruled list instead of boxes —— */
.cap-group + .cap-group { margin-top: 48px; }
.cap-head { display: flex; align-items: baseline; gap: 12px; padding-bottom: 14px; border-bottom: 1px solid var(--vp-c-divider); }
.cap-head h3 { margin: 0; font-size: 17px; font-weight: 700; }
.cap-head span { color: var(--vp-c-text-3); font-size: 14px; }
.caps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 32px; }
.cap { position: relative; display: block; padding: 16px 28px 16px 0; border-bottom: 1px solid var(--vp-c-gutter); text-decoration: none; color: inherit; transition: opacity .7s ease; }
.cap b { display: block; font-size: 15.5px; font-weight: 600; transition: color .2s; }
.cap code { display: block; margin-top: 4px; font: 12.5px var(--vp-font-family-mono); color: var(--vp-c-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; background: none; padding: 0; }
.cap .arrow { position: absolute; right: 4px; top: 50%; transform: translate(-6px, -50%); opacity: 0; color: var(--vp-c-brand-1); transition: opacity .2s, transform .2s; }
.cap:hover b { color: var(--vp-c-brand-1); }
.cap:hover .arrow { opacity: 1; transform: translate(0, -50%); }
.cap.pkg code { color: var(--vp-c-brand-1); }

/* —— 5 Numbers —— */
.stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--vp-c-divider); border-bottom: 1px solid var(--vp-c-divider); }
.stat { padding: 32px 24px 32px 0; }
.stat + .stat { padding-left: 24px; border-left: 1px solid var(--vp-c-divider); }
.stat b, .perf-item b { display: block; font-size: 56px; line-height: 1; letter-spacing: -0.045em; font-weight: 750; font-variant-numeric: tabular-nums; background: linear-gradient(100deg, #c7d2fe, #7dd3fc 40%, #6ee7b7 70%, #f9a8d4); -webkit-background-clip: text; background-clip: text; color: transparent; }
.stat span, .perf-item span { display: block; margin-top: 12px; color: var(--vp-c-text-2); font-size: 14px; line-height: 1.5; }
.perf-head { margin-top: 64px; }
.perf-head h3 { margin: 10px 0 0; font-size: 26px; letter-spacing: -0.02em; font-weight: 700; }
.perf { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 24px; }
.perf-item { padding: 28px; border-radius: 20px; background: rgba(255, 255, 255, .04); border: 1px solid var(--vp-c-divider); }
.perf-item b { font-size: 44px; }
.perf-note { margin: 16px 0 0; font: 12.5px var(--vp-font-family-mono); color: var(--vp-c-text-3); }

/* —— 6 Terminal —— */
.term { border-radius: 18px; overflow: hidden; background: #0f111a; color: #e6e8f2; box-shadow: 0 0 0 1px rgba(15, 17, 26, .1), 0 30px 70px -30px rgba(15, 17, 40, .5); }
.term-bar { display: flex; align-items: center; gap: 7px; height: 42px; padding: 0 16px; background: #161927; border-bottom: 1px solid rgba(255, 255, 255, .06); }
.term-bar i { width: 11px; height: 11px; border-radius: 50%; background: #ff5f57; }
.term-bar i:nth-child(2) { background: #febc2e; }
.term-bar i:nth-child(3) { background: #28c840; }
.term-bar em { margin-left: auto; font: 11.5px var(--vp-font-family-mono); font-style: normal; color: #5f6480; }
.term-step { padding: 20px 24px; }
.term-step + .term-step { border-top: 1px solid rgba(255, 255, 255, .06); }
.term-note { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; font-size: 14px; color: #8b90a6; line-height: 1.55; }
.term-note .no { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; background: rgba(255, 255, 255, .08); font: 600 11px var(--vp-font-family-mono); color: #c7d2fe; flex: none; }
.term-note b { color: #fff; font-weight: 600; }
.term-line { display: flex; align-items: center; gap: 12px; margin-top: 12px; padding: 12px 14px; border-radius: 10px; background: rgba(255, 255, 255, .04); }
.term-line code { flex: 1; min-width: 0; font: 13px/1.6 var(--vp-font-family-mono); color: #e6e8f2; white-space: nowrap; overflow-x: auto; background: none; padding: 0; scrollbar-width: thin; }
.term-line code::before { content: '$ '; color: #6ee7b7; }
.copy { flex: none; font-size: 12px; font-weight: 500; color: #c7cbe0; background: rgba(255, 255, 255, .08); border-radius: 7px; padding: 5px 10px; cursor: pointer; transition: background .2s; }
.copy:hover { background: rgba(255, 255, 255, .14); }
.more { margin-top: 20px; font-size: 15px; }
.more a { color: var(--vp-c-brand-1); text-decoration: none; font-weight: 500; }

.end { display: flex; align-items: center; gap: 28px; margin-top: 88px; padding: 36px 40px; border-radius: 24px; border: 1px solid transparent;
  background: linear-gradient(var(--vp-c-bg-alt), var(--vp-c-bg-alt)) padding-box, linear-gradient(100deg, rgba(99, 102, 241, .55), rgba(14, 165, 233, .45), rgba(16, 185, 129, .45), rgba(236, 72, 153, .55)) border-box; }
.end svg { flex: none; }
.end-text { flex: 1; min-width: 0; }
.end h2 { font-size: 32px; margin: 0; }
.end p { margin: 6px 0 0; color: var(--vp-c-text-2); font-size: 16px; }
.end-cta { display: flex; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }

/* —— Footer —— */
.foot { border-top: 1px solid var(--vp-c-divider); padding: 56px 0 40px; }
.foot-cols { display: grid; grid-template-columns: 1.3fr repeat(6, minmax(0, 1fr)); gap: 24px; }
.foot-brand { display: flex; align-items: center; gap: 10px; align-self: start; }
.foot-brand b { font-size: 17px; letter-spacing: -0.01em; }
.foot-col h4 { margin: 0 0 14px; font-size: 13px; font-weight: 600; color: var(--vp-c-text-1); }
.foot-col a { display: block; margin: 0 0 9px; font-size: 13.5px; color: var(--vp-c-text-2); text-decoration: none; transition: color .2s; }
.foot-col a:hover { color: var(--vp-c-brand-1); }
.foot-note { margin: 40px 0 0; padding-top: 20px; border-top: 1px solid var(--vp-c-gutter); font-size: 12.5px; color: var(--vp-c-text-3); }

@media (max-width: 1080px) {
  .foot-cols { grid-template-columns: repeat(4, minmax(0, 1fr)); row-gap: 32px; }
  .foot-brand { grid-column: 1 / -1; }
}
@media (max-width: 960px) {
  .hero { padding: 48px 0 72px; }
  .hero-grid { grid-template-columns: minmax(0, 1fr); gap: 40px; }
  h1 { font-size: 52px; }
  .bento { grid-template-columns: 1fr; }
  .card, .c-native, .c-web, .c-types, .c-arch { grid-column: auto; }
  .c-arch { grid-template-columns: 1fr; gap: 24px; }
  .arch-right :deep(ol) { grid-template-columns: 1fr; }
  .caps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .head.row { flex-direction: column; align-items: flex-start; }
  .end { flex-direction: column; align-items: flex-start; }
  .end-cta { justify-content: flex-start; }
}
@media (max-width: 640px) {
  .wrap { padding: 0 20px; }
  h1 { font-size: 40px; }
  .lead { font-size: 17px; }
  h2 { font-size: 32px; }
  .sub { font-size: 16px; }
  .band { padding: 72px 0; }
  .caps { grid-template-columns: 1fr; }
  .rule-list { grid-template-columns: 1fr; }
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stat:nth-child(3) { padding-left: 0; border-left: 0; }
  .stat:nth-child(n + 3) { border-top: 1px solid var(--vp-c-divider); }
  .stat b { font-size: 40px; }
  .perf { grid-template-columns: 1fr; }
  .perf-item b { font-size: 36px; }
  .term-step { padding: 16px; }
  .end { padding: 28px 24px; }
  .foot-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .iris-text { animation: none; }
  .reveal { transition: none; }
}
</style>
