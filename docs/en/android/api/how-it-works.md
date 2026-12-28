---
type: concept
---

# How the runtime works

Nacre is a JavaScript runtime on Android. A single bundled JS file drives your app's logic and UI while the runtime executes it and exposes Android views and system capabilities as global classes and objects.

Everything on this page applies across all APIs and is not repeated on individual reference pages.

## How your code runs

**The app's JS is a single bundle.** It is packaged into the app at build time. The runtime does not load separate files dynamically; `import` statements in source code must be bundled (for example with esbuild) into one file.

**Runs once when the process starts.** When the app process starts, the runtime executes this bundle from top to bottom before any UI exists. As long as the process stays alive, the top-level script does not run a second time.

**Finishing the top-level script does not exit the app.** Once top-level execution finishes, the app keeps running and waits for events, timers, and `Promise` settlements. Listeners and variables registered at top level remain active for the lifetime of the process.

**Always strict mode.** Assigning to read-only properties or referencing undeclared variables throws immediately. You do not need to write `'use strict'`.

**UI lives on an `Activity` created by the system.** An [`Activity`](activity.md) is the window the system creates for your app. JS cannot construct an `Activity` directly. When the system creates one, [`application`](application.md) dispatches `activitycreate`, where you build the view hierarchy:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  const hello = new TextView(activity);
  hello.text = 'Hello';
  hello.setTextSize(0, 64); // 64 px
  root.addView(hello);
  activity.setContentView(root);

  // Content draws edge-to-edge by default; inset padding using systemBars in px
  root.addEventListener('insetschange', (ev) => {
    const insets = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(insets.left, insets.top, insets.right, insets.bottom);
  });
});
```

**Effect**

- When the app launches, `Hello` appears at the top-left below the status bar.
- Every Nacre Android app starts with this pattern.

Top-level code is suited for non-UI initialization: reading app metadata, loading storage, starting network requests, and registering listeners. See [`Activity`](activity.md), [`LinearLayout`](linear-layout.md), [`TextView`](text-view.md), and [Avoiding system bars and cutouts](../guides/window-insets.md) for details.

## Activities come and go

An activity's lifetime differs from the process lifetime:

- **Process starts before any activity.** At top-level execution, `application.activities` is empty. The system creates the first activity afterward, so a top-level `activitycreate` listener is guaranteed to receive it.
- **Closing the last activity leaves the runtime running.** After the user closes the last activity with Back, timers and network requests continue until the system terminates the process.
- **Reopening creates a new activity without re-running top-level code.** If the process is still alive when the user taps the app icon again, a new `Activity` is created and another `activitycreate` fires. Always build UI inside `activitycreate`.
- **`activitydestroy` fires before destruction.** Inside that listener the activity and its views are still usable.

See [Handling activities and their lifecycle](../guides/activities.md) for lifecycle events, back handling, and configuration changes.

## What is available

- Full JS standard library: `Promise`, `Map`, `JSON`, typed arrays, iterators, and more
- `console`, [timers](timers.md) (`setTimeout`, etc.), [`performance`](performance.md), [`crypto`](crypto.md), [`Intl.NumberFormat`](intl.md), [`Intl.DateTimeFormat`](intl-date.md), [`Intl.PluralRules`](intl-plural.md), [`requestAnimationFrame()`](request-animation-frame.md)
- Networking: [`fetch`](fetch.md), [`URL`](url.md), [`WebSocket`](websocket.md)
- [Text, bytes, and cloning](web-globals.md): `TextEncoder`, `TextDecoder`, `btoa`, `atob`, `structuredClone`
- Events: [`EventTarget`](event-target.md), `addEventListener()`
- Errors: [`DOMException`](dom-exception.md)
- Android native classes: `View`, `TextView`, `LinearLayout`, etc., named after their Java classes

Only the classes listed in the [API overview](README.md) exist. Referencing unlisted Java classes throws `ReferenceError`.

## JS and UI share one thread

JS execution, view layout and drawing, and touch handling all run sequentially on the Android main thread (Main Looper). One JS turn runs to completion without interruption.

This has two immediate consequences:

**UI updates take effect immediately.** Reading a property right after setting it returns the new value, and all changes made in one JS turn appear together on screen once the turn finishes.

**No concurrency locks needed.** Callbacks run one after another, never concurrently.

**Layout results are only available after layout.** View coordinates and dimensions (`left`, `top`, `width`, `height`) are computed by Android during layout; reading them right after modifying a view still reflects the previous layout. Listen to the view's `layout` event to run code after layout completes.

### Heavy non-UI computation

Because JS runs continuously until a turn finishes, long CPU work (parsing large payloads, sorting huge arrays) stalls frames and touch input until it returns.

Break heavy computation into chunks using timers so the main loop can render frames in between:

```js
/** @type {number[]} */
const items = [];
for (let i = 0; i < 100000; i++) items.push(i);

let sum = 0;
let index = 0;

function step() {
  // Process 2000 items per turn
  const end = Math.min(index + 2000, items.length);
  for (; index < end; index++) sum += items[index];

  if (index < items.length) {
    setTimeout(step, 0);
  } else {
    console.log('done', sum);
  }
}
step();
```

**Result**: 100,000 items are summed across 50 chunks and the console prints `done 4999950000`.

When many timers expire together, the runtime runs for up to 8 ms before yielding for rendering and input. If a single timer callback takes longer than 50 ms, the runtime logs a warning with the duration:

```
Timer callback blocked the main thread for 83 ms; this frame will drop
```

Split that callback into smaller chunks if you see this warning.

## Blocking work runs off the main thread

Network requests, file I/O, and image decoding run on background threads and deliver results back to JS via `Promise` so the UI stays responsive:

```js
const res = await fetch('https://httpbin.org/get');
const data = await res.json();
console.log(typeof data);
```

**Result**: Once the request finishes, the console prints `object`. The UI remains interactive while waiting.

## Two async patterns: Promises and events

| Pattern | Mechanism | Examples |
| --- | --- | --- |
| One-shot operation returning a result | `Promise` | `fetch()`, file reads, image decoding, `view.animate()` |
| Repeated notifications | Events | Clicks, scrolls, app moving to background |

## Events

Every event-emitting object inherits from [`EventTarget`](event-target.md) and uses `addEventListener(type, callback)` and `removeEventListener(type, callback)`. Registering the same listener function twice for the same event type counts once.

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.text = 'Tap me';
  label.isClickable = true;
  label.addEventListener('click', (ev) => {
    console.log(ev.type, ev.target === label);
  });
  e.activity.setContentView(label);
});
```

**Effect**: When `label` is tapped on screen, the console prints `click true`.

Event rules:

- **Target-only delivery.** Events do not bubble to parent views and have no capture phase.
- **Async vs. sync events.** Most notification events (`click`, `start`, `resume`, `back`, `available`, etc.) are queued for the next main-loop turn and cannot be canceled (`cancelable === false`). Events that require immediate answers or same-frame coordination (`layout`, `scroll`, `input`, `editoraction`, `touchstart`/`touchmove`/`touchend`/`touchcancel`, `touchintercept`, `longclick`, `insetschange`, `activitycreate`, `activitydestroy`, and the four window insets animation events) dispatch synchronously; some of them (`touchstart`, `touchintercept`, `longclick`, `editoraction`) support `preventDefault()`.
- **Exceptions in listeners do not stop other listeners or crash the app.** Remaining listeners still run, and the uncaught error dispatches `error` on [`application`](application.md). Without `preventDefault()`, the runtime logs an `Uncaught` error.
- **Open event names.** Manually calling `dispatchEvent()` runs listeners synchronously before `dispatchEvent()` returns.

## Native objects

Instances of `View`, `TextView`, and other native classes wrap Android native objects directly on construction:

- **View constructors require `Activity`.** Every view constructor takes `activity`; omitting it or passing another type throws `TypeError`.
- **Automatic memory management.** Once no JS references remain and the object is detached from any view hierarchy, it is collected automatically.
- **Identity equality.** The same native object always returns the same JS wrapper, so `===` works (for example, `root.getChildAt(0) === label`).
- **JS subclassing stays on the JS side.** Android does not call overridden native methods on JS subclasses; see [Native classes](native-classes.md#subclassing-and-custom-data).

## Errors

- Wrong argument types, missing required arguments, writing to read-only properties, or calling private/abstract constructors throws `TypeError`.
- Out-of-range numeric arguments throw `RangeError` (for example, `activity.screenBrightness = 1.5`).
- Invalid object state or tree operations throw [`DOMException`](dom-exception.md) (for example, calling `activity.finish()` after destruction throws `InvalidStateError`).
- Invalid enum strings on warn-and-ignore properties (`LinearLayout.orientation`, `Activity.requestedOrientation`, `Activity.softInputAdjust`, `ViewGroup.touchIntercept`) log a `[Nacre]` warning and leave the value unchanged, whereas invalid enums in methods or strict properties throw `TypeError`; see [Enums](enums.md).
- Uncaught exceptions and unhandled `Promise` rejections do not terminate the app; listen to `error` and `unhandledrejection` on [`application`](application.md) to handle them centrally.

## Units of length

All screen lengths use **native physical pixels (`px`)** with no implicit `dp` scaling. Multiply by `activity.density` in JS when you want `dp` scaling. Time is typically in milliseconds (nanoseconds for `Choreographer`), and angles are in degrees. See [Units](units.md).

## See also

- [`application`](application.md): represents the running app, activity lifecycle, and global events
- [`Activity`](activity.md): window hosting the UI
- [Native classes](native-classes.md): naming, constructors, layout params, and subclassing
- [Units](units.md)
- [Handling activities and their lifecycle](../guides/activities.md)
