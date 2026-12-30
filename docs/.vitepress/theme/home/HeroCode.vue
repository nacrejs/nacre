<script setup>
// The single live demo above the fold: an editor with one main.js per platform (iOS, Android,
// macOS) and, overlapping its lower-right corner, the interactive device that code produces.
// Clicking the native button fires its platform press effect, increments the counter, flashes
// the JS event listener lines, and highlights the corresponding native class in the view-tree strip.
import { computed, ref, watch } from 'vue';

const props = defineProps({
  platform: { type: String, required: true },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  treeLabel: { type: String, default: '' },
});
const emit = defineEmits(['update:platform']);

const SRC = {
  ios: {
    lines: [
      "application.addEventListener('sceneconnect', (e) => {",
      "  const win = new UIWindow(e.scene);",
      "  const page = new UIViewController();",
      "  page.view.backgroundColor = UIColor.systemBackgroundColor;",
      "  win.rootViewController = page;",
      "  win.makeKeyAndVisible();",
      "  const title = new UILabel();",
      "  title.text = 'Hello, Nacre';",
      "  title.font = UIFont.systemFontOfSize(28, { weight: 'semibold' });",
      "  page.view.addSubview(title);",
      "  const btn = UIButton.buttonWithType('system');",
      "  btn.setTitle('Tap me', { forState: ['normal'] });",
      "  let taps = 0;",
      "  btn.addEventListener('click', () => {",
      "    title.text = `Taps: ${++taps}`;",
      "  });",
      "});",
    ],
    listener: [13, 14, 15],
    tree: ['UIWindow', 'UILabel', 'UIButton'],
  },
  android: {
    lines: [
      "application.addEventListener('activitycreate', (e) => {",
      "  const activity = e.activity;",
      "  const column = new LinearLayout(activity);",
      "  column.orientation = 'vertical';",
      "  const title = new TextView(activity);",
      "  title.text = 'Hello, Nacre';",
      "  title.setTextSize(2, 28);",
      "  const btn = new TextView(activity);",
      "  btn.text = 'Tap me';",
      "  btn.setTextColor(Color.WHITE);",
      "  let taps = 0;",
      "  btn.addEventListener('click', () => {",
      "    title.text = `Taps: ${++taps}`;",
      "  });",
      "  column.addView(title); column.addView(btn);",
      "  activity.setContentView(column);",
      "});",
    ],
    listener: [11, 12, 13],
    tree: ['Activity', 'LinearLayout', 'TextView'],
  },
  macos: {
    lines: [
      "application.addEventListener('applicationdidfinishlaunching', () => {",
      "  const win = new NSWindow(new CGRect(0, 0, 480, 320), {",
      "    styleMask: ['titled', 'closable', 'resizable'],",
      "    backing: 'buffered', defer: false,",
      "  });",
      "  const title = new NSTextField();",
      "  title.isEditable = false; title.isBordered = false;",
      "  title.stringValue = 'Hello, Nacre';",
      "  const btn = new NSButton();",
      "  btn.title = 'Click me';",
      "  let clicks = 0;",
      "  btn.addEventListener('action', () => {",
      "    title.stringValue = `Clicks: ${++clicks}`;",
      "  });",
      "  win.contentView?.addSubview(title);",
      "  win.contentView?.addSubview(btn);",
      "  win.makeKeyAndOrderFront(null);",
      "});",
    ],
    listener: [11, 12, 13],
    tree: ['NSWindow', 'NSTextField', 'NSButton'],
  },
};
const TABS = [['ios', 'iOS'], ['android', 'Android'], ['macos', 'macOS']];

const KW = /^(const|let|new|null|false|true)$/;
const TY = /^(UI[A-Za-z]+|NS[A-Za-z]+|CGRect|FrameLayout|LinearLayout|TextView|Color|GradientDrawable|Typeface)$/;
function tokens(line) {
  const out = [];
  const re = /(`[^`]*`|'[^']*'|\d+|[A-Za-z_]+|\s+|.)/g;
  let m;
  while ((m = re.exec(line))) {
    const s = m[0];
    let c = '';
    if (s[0] === "'" || s[0] === '`') c = 's';
    else if (/^\d/.test(s)) c = 'n';
    else if (KW.test(s)) c = 'k';
    else if (TY.test(s)) c = 'ty';
    else if (/^[a-zA-Z]+$/.test(s) && line[m.index + s.length] === '(') c = 'f';
    out.push([s, c]);
  }
  return out;
}
const HL = Object.fromEntries(
  Object.entries(SRC).map(([k, v]) => [k, { lines: v.lines.map(tokens), listener: new Set(v.listener), tree: v.tree }]),
);
const current = computed(() => HL[props.platform]);

const taps = ref(0);
const flash = ref(false);
const ripple = ref(0);
let timer = 0;

watch(() => props.platform, () => {
  taps.value = 0;
  flash.value = false;
  ripple.value = 0;
});

function triggerTap() {
  taps.value += 1;
  ripple.value += 1;
  flash.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => (flash.value = false), 560);
}

const displayTitle = computed(() => {
  if (taps.value === 0) return 'Hello, Nacre';
  return props.platform === 'macos' ? `Clicks: ${taps.value}` : `Taps: ${taps.value}`;
});
</script>

<template>
  <div class="hc" :class="platform">
    <div class="glow" aria-hidden="true" />
    <div class="editor">
      <div class="bar">
        <i /><i /><i />
        <div class="tabs" role="tablist">
          <button v-for="[id, name] in TABS" :key="id" type="button" role="tab" :aria-selected="platform === id" :class="{ on: platform === id }" @click="emit('update:platform', id)">{{ name }}</button>
        </div>
        <em>main.js</em>
      </div>
      <pre><span v-for="(l, i) in current.lines" :key="platform + i" class="ln" :class="{ ran: flash && current.listener.has(i) }"><span v-for="(p, j) in l" :key="j" :class="p[1]">{{ p[0] }}</span>{{ '\n' }}</span></pre>
      <div class="tree-bar">
        <span class="tree-k">{{ treeLabel }}</span>
        <div class="tree-nodes">
          <template v-for="(node, idx) in current.tree" :key="node">
            <span v-if="idx > 0" class="tree-sep" aria-hidden="true">→</span>
            <code :class="{ lit: flash && idx === 2 }">{{ node }}</code>
          </template>
        </div>
      </div>
    </div>

    <!-- Interactive native preview -->
    <div class="device" :aria-label="label">
      <div v-if="platform === 'ios'" class="phone iphone">
        <div class="island" />
        <div class="status"><span>12:00</span><span>●●● ▮</span></div>
        <div class="dev-body">
          <span class="dev-pill">UIKit</span>
          <div class="title">{{ displayTitle }}</div>
          <button type="button" class="dev-btn ios-btn" @click="triggerTap">Tap me</button>
          <span v-if="hint" class="tap-hint" :class="{ done: taps > 0 }">{{ taps > 0 ? 'click → UILabel' : hint }}</span>
        </div>
        <div class="bar-home" />
      </div>
      <div v-else-if="platform === 'android'" class="phone pixel">
        <div class="punch" />
        <div class="status"><span>12:00</span><span>▾ ▮</span></div>
        <div class="dev-body">
          <span class="dev-pill">Android View</span>
          <div class="title">{{ displayTitle }}</div>
          <button type="button" class="dev-btn and-btn" @click="triggerTap">
            Tap me
            <span :key="ripple" class="ripple" :class="{ go: ripple > 0 }" />
          </button>
          <span v-if="hint" class="tap-hint" :class="{ done: taps > 0 }">{{ taps > 0 ? 'click → TextView' : hint }}</span>
        </div>
        <div class="bar-home" />
      </div>
      <div v-else class="mac">
        <div class="mac-bar"><i /><i /><i /><em>Nacre · AppKit</em></div>
        <div class="dev-body mac-body">
          <div class="title">{{ displayTitle }}</div>
          <button type="button" class="dev-btn mac-btn" @click="triggerTap">Click me</button>
          <span v-if="hint" class="tap-hint" :class="{ done: taps > 0 }">{{ taps > 0 ? 'action → NSTextField' : hint }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hc { position: relative; min-width: 0; padding-top: 4px; min-height: 590px; }
.glow { position: absolute; inset: -10% -8% -4% -8%; z-index: 0; pointer-events: none; filter: blur(54px); opacity: .58;
  background:
    radial-gradient(40% 45% at 20% 25%, rgba(99, 102, 241, .55), transparent 70%),
    radial-gradient(38% 40% at 85% 20%, rgba(14, 165, 233, .45), transparent 70%),
    radial-gradient(40% 45% at 30% 90%, rgba(16, 185, 129, .35), transparent 70%),
    radial-gradient(35% 40% at 90% 85%, rgba(236, 72, 153, .4), transparent 70%); }

.editor { position: relative; z-index: 1; min-width: 0; max-width: 100%; margin-right: 92px; background: #0f111a; border-radius: 16px; overflow: hidden;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, .08), 0 32px 84px -20px rgba(15, 17, 40, .58); }
.bar { display: flex; align-items: center; gap: 7px; height: 42px; padding: 0 14px; background: #161927; border-bottom: 1px solid rgba(255, 255, 255, .06); }
.bar > i { width: 11px; height: 11px; border-radius: 50%; background: #ff5f57; }
.bar > i:nth-child(2) { background: #febc2e; }
.bar > i:nth-child(3) { background: #28c840; }
.tabs { display: flex; gap: 2px; margin-left: 14px; }
.tabs button { padding: 4px 11px; border-radius: 7px; font-size: 12px; font-weight: 500; color: #8b90a6; cursor: pointer; transition: background .2s, color .2s; }
.tabs button:hover { color: #d6d9e6; }
.tabs button.on { background: rgba(255, 255, 255, .1); color: #fff; }
.bar em { margin-left: auto; font: 11.5px var(--vp-font-family-mono); font-style: normal; color: #5f6480; }
pre { margin: 0; padding: 14px 0 16px; min-height: calc(17 * 19px + 30px); font: 11.75px/19px var(--vp-font-family-mono); color: #e6e8f2; overflow-x: auto; counter-reset: ln; }
.ln { display: block; padding-right: 18px; white-space: pre; transition: background .35s; animation: in .32s ease both; }
.ln::before { counter-increment: ln; content: counter(ln); display: inline-block; width: 34px; padding-right: 14px; text-align: right; color: #3d425c; }
.ln.ran { background: rgba(125, 211, 252, .18); }
@keyframes in { from { opacity: 0; transform: translateX(-4px); } }
.k { color: #c4a7ff; } .ty { color: #6ee7f9; } .s { color: #fda4af; } .n { color: #fcd34d; } .f { color: #86efac; }

/* Live native view-tree strip at the bottom of the editor */
.tree-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 10px 14px; background: #141725; border-top: 1px solid rgba(255, 255, 255, .06); font: 11px var(--vp-font-family-mono); }
.tree-k { color: #6f7591; }
.tree-nodes { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.tree-sep { color: #474d68; }
.tree-nodes code { padding: 2px 7px; border-radius: 6px; background: rgba(255, 255, 255, .06); color: #c8cde0; font-size: 11px; transition: background .25s, color .25s, box-shadow .25s; }
.tree-nodes code.lit { background: rgba(14, 165, 233, .22); color: #7dd3fc; box-shadow: 0 0 0 1px rgba(125, 211, 252, .45); }

.device { position: absolute; z-index: 2; right: 0; top: 278px; }
.phone { position: relative; width: 170px; background: #ffffff; overflow: hidden; color: #11131a; box-shadow: 0 0 0 7px #0d0d10, 0 0 0 8px #3a3a3e, 0 32px 64px -10px rgba(0, 0, 0, .5); animation: pop .45s cubic-bezier(.2, .8, .2, 1) both; }
.iphone { height: 312px; border-radius: 28px; }
.pixel { height: 320px; border-radius: 18px; }
.island { position: absolute; top: 9px; left: 50%; width: 52px; height: 15px; transform: translateX(-50%); background: #000; border-radius: 99px; }
.punch { position: absolute; top: 7px; left: 50%; width: 8px; height: 8px; transform: translateX(-50%); background: #000; border-radius: 50%; }
.status { position: absolute; top: 10px; left: 16px; right: 14px; display: flex; justify-content: space-between; font-size: 8.5px; font-weight: 600; }
.pixel .status { top: 5px; left: 14px; right: 14px; font-weight: 500; }
.dev-body { position: absolute; inset: 44px 14px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
.dev-pill { font: 600 9.5px var(--vp-font-family-mono); letter-spacing: .04em; text-transform: uppercase; padding: 3px 8px; border-radius: 99px; background: #f2f3f8; color: #5b6075; }
.title { font-size: 18px; font-weight: 700; letter-spacing: -.02em; white-space: nowrap; }
.dev-btn { cursor: pointer; user-select: none; }
.ios-btn { padding: 7px 18px; border-radius: 99px; font-size: 13px; font-weight: 600; color: #fff; background: #007aff; transition: opacity .12s, transform .12s; }
.ios-btn:active { opacity: .65; transform: scale(.97); }
.and-btn { position: relative; overflow: hidden; padding: 8px 18px; border-radius: 10px; font-size: 12.5px; font-weight: 600; color: #fff; background: #4f46e5; box-shadow: 0 4px 12px -2px rgba(79, 70, 229, .45); }
.ripple { position: absolute; left: 50%; top: 50%; width: 100px; height: 100px; margin: -50px 0 0 -50px; border-radius: 50%; background: rgba(255, 255, 255, .38); transform: scale(0); opacity: 0; pointer-events: none; }
.ripple.go { animation: ripple .55s ease-out; }
@keyframes ripple { 0% { transform: scale(0); opacity: 1; } 70% { opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
.tap-hint { font: 500 10px var(--vp-font-family-mono); color: #767c91; margin-top: 4px; }
.tap-hint.done { color: #4f46e5; }
.bar-home { position: absolute; bottom: 6px; left: 50%; width: 54px; height: 3px; transform: translateX(-50%); border-radius: 2px; background: #111; opacity: .75; }

.mac { position: relative; width: 290px; height: 196px; border-radius: 12px; overflow: hidden; background: #f6f6f7; color: #1d1d1f; box-shadow: 0 0 0 1px rgba(0, 0, 0, .18), 0 32px 64px -10px rgba(0, 0, 0, .5); animation: pop .45s cubic-bezier(.2, .8, .2, 1) both; }
.mac-bar { height: 28px; display: flex; align-items: center; gap: 6px; padding: 0 11px; background: #ececef; border-bottom: 1px solid #dadce0; }
.mac-bar i { width: 10px; height: 10px; border-radius: 50%; background: #ff5f57; }
.mac-bar i:nth-child(2) { background: #febc2e; }
.mac-bar i:nth-child(3) { background: #28c840; }
.mac-bar em { margin-left: auto; font: 10.5px var(--vp-font-family-base); font-style: normal; color: #6e6e73; }
.mac-body { inset: 28px 16px 12px; }
.mac-btn { padding: 5px 16px; border-radius: 7px; font-size: 12.5px; font-weight: 500; color: #1d1d1f; background: #fff; border: 1px solid #c7c7cc; box-shadow: 0 1px 2px rgba(0, 0, 0, .06); transition: background .1s; }
.mac-btn:active { background: #e5e5ea; }
@keyframes pop { from { opacity: 0; transform: translateY(10px) scale(.97); } }

@media (max-width: 960px) {
  .editor { margin-right: 0; }
  .device { position: relative; top: auto; display: flex; justify-content: center; margin-top: 20px; }
  .hc { min-height: 0; }
}
@media (max-width: 640px) {
  pre { font-size: 11px; line-height: 18px; min-height: 0; }
  .tabs button { padding: 4px 8px; }
  .bar em { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ln, .phone, .mac, .ripple { animation: none; }
}
</style>
