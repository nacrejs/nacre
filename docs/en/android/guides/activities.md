# Handling activities and their lifecycle

This guide explains how to build UI when an activity arrives, respond to foreground/background/destruction transitions, and handle configuration changes and memory warnings. It uses `activitycreate`, `activitydestroy`, and `trimmemory` on [`application`](../api/application.md), along with lifecycle events, `lifecycleState`, and `configuration` on [`Activity`](../api/activity.md).

An activity is a window created by Android for your app. Your process and your activities have different lifetimes: `main.js` runs once at process startup, while activities are created and destroyed by the system and the runtime keeps running even after the last activity closes. See [How the runtime works](../api/how-it-works.md#activities-come-and-go) for the underlying model.

## Recommended practices

- **Build your UI synchronously inside `activitycreate`.** This event fires right after the activity is created and before its first frame, so the root view passed to [`activity.setContentView()`](../api/activity.md#instance-methods) is ready for frame one. No activity exists when top-level `main.js` executes.
- **Register activity event listeners inside `activitycreate`.** Lifecycle events that already occurred before registration are not replayed; registering inside `activitycreate` ensures you receive the initial `start` and `resume`.
- **Encapsulate UI creation in a function called for each new activity.** Every view constructor (`new TextView(activity)`, etc.) binds to its creating `Activity`. When the user closes an activity and reopens the app while the process is still alive, a new `Activity` arrives without re-running `main.js`. Keep app state in JS variables or [`application.storage`](../api/shared-preferences.md) and build a fresh view tree for the new activity.
- **Configuration changes do not recreate the activity.** Dark mode switches and rotations keep the same `Activity` instance; read the updated `activity.configuration` in `configurationchange` and update your UI in place.

## First example

Starting from an empty app: build UI when an activity arrives and log lifecycle transitions.

```js
console.log('main.js ran, activities:', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const title = new TextView(activity);
  title.text = 'Hello';
  title.setTextSize(0, dp(28));
  root.addView(title);
  activity.setContentView(root);

  // Content draws edge-to-edge by default; pad using system bar insets in native px
  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(
      bars.left + dp(24),
      bars.top + dp(16),
      bars.right + dp(24),
      bars.bottom,
    );
  });

  for (const type of ['start', 'resume', 'pause', 'stop']) {
    activity.addEventListener(type, () => console.log('activity', type));
  }
  console.log('activity ready', activity.lifecycleState, application.activities.length);
});

application.addEventListener('activitydestroy', (e) => {
  console.log('activity destroying', e.activity.lifecycleState);
});
```

**Effect**

- The console logs `main.js ran, activities: 0` first.
- The screen displays `Hello` below the status bar, and the console logs `activity ready created 1`, followed by `activity start` and `activity resume`.
- Switching to another app logs `activity pause` and `activity stop`; returning logs `activity start` and `activity resume`.
- Closing the activity with Back logs `activity destroying`.

## Knowing when an activity enters foreground or background

Four lifecycle events fire on `Activity`:

| Event | When it is dispatched |
| --- | --- |
| `start` | The activity becomes visible |
| `resume` | The activity is in the foreground and accepts user interaction |
| `pause` | The activity leaves the foreground |
| `stop` | The activity is no longer visible |

Start foreground-only work (polling, refresh timers, animations) in `resume` and stop it in `pause`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const clock = new TextView(activity);
  clock.setTextSize(0, Math.round(24 * activity.density));
  activity.setContentView(clock);

  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;
  const tick = () => { clock.text = new Date().toLocaleTimeString(); };

  activity.addEventListener('resume', () => {
    tick();
    if (timer === null) timer = setInterval(tick, 1000);
  });
  activity.addEventListener('pause', () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  });
});
```

**Effect**: The clock updates every second while the activity is in the foreground, pauses when another app opens, and refreshes immediately on return.

For app-wide foreground state across all activities, listen to `foreground` and `background` on [`application`](../api/application.md) or read `application.isForeground`.

To inspect an activity's current stage, read `activity.lifecycleState` (`'initialized'`, `'created'`, `'started'`, `'resumed'`, or `'destroyed'`) rather than tracking the last received event name.

> **Note**: Events that occurred prior to subscribing are not replayed. If you attach a `resume` listener after the activity is already resumed, it will fire on the next transition back to the foreground.

## Saving data when leaving an activity

Save user-edited input in `pause`, which fires both when switching apps and when closing the activity:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const field = new EditText(activity);
  field.hint = 'Write something';
  const saved = application.storage.get('draft');
  if (typeof saved === 'string') field.text = saved;
  activity.setContentView(field);

  activity.addEventListener('pause', () => {
    application.storage.set('draft', field.text);
  });
});
```

**Effect**: Typing into the field, closing the activity with Back, and reopening the app restores the saved text into the new activity's input field.

## When an activity is destroyed

Right before destruction, `application` dispatches `activitydestroy`. Afterward, the activity is removed from `application.activities` and `activity.lifecycleState` becomes `'destroyed'`.

Calling `finish()`, `finishAndRemoveTask()`, `moveTaskToBack()`, `reportFullyDrawn()`, `requestPermissions()`, or `shouldShowRequestPermissionRationale()` on a destroyed activity throws `InvalidStateError`.

## Closing an activity or moving to the background

Call `activity.finish()` to close the activity, or `activity.moveTaskToBack()` to send the task to the background without closing it:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const close = new TextView(activity);
  close.text = 'Close activity';
  close.setTextSize(0, dp(20));
  close.isClickable = true;
  close.addEventListener('click', () => activity.finish());

  const away = new TextView(activity);
  away.text = 'Move to background';
  away.setTextSize(0, dp(20));
  away.isClickable = true;
  away.addEventListener('click', () => {
    activity.moveTaskToBack();
  });

  root.addView(close);
  root.addView(away);
  activity.setContentView(root);
});
```

**Effect**

- Tapping "Close activity" finishes the activity and triggers `activitydestroy`. Reopening the app creates a new activity and fires `activitycreate`.
- Tapping "Move to background" returns to the launcher without destroying the activity; reopening returns to the same instance and fires `start` and `resume`.

`finish()` leaves the task in Recents; use `finishAndRemoveTask()` to remove it from Recents too. `moveTaskToBack()` accepts an optional `{ nonRoot?: boolean }` object.

## Reopening after the last activity closes

When the last activity closes, the runtime stays alive (`application.activities` becomes empty, while timers and requests keep running). Reopening the app creates a new activity and fires `activitycreate` again without re-executing `main.js`.

Put UI construction into a function called for each incoming `activity`:

```js
let taps = 0;

/** @param {Activity} activity */
function buildUI(activity) {
  const button = new TextView(activity);
  button.setTextSize(0, Math.round(24 * activity.density));
  button.isClickable = true;
  button.text = taps === 0 ? 'Tap me' : 'Tapped ' + taps + ' times';
  button.addEventListener('click', () => {
    taps++;
    button.text = 'Tapped ' + taps + ' times';
  });
  activity.setContentView(button);
}

application.addEventListener('activitycreate', (e) => buildUI(e.activity));
```

**Effect**: Tapping a few times, closing the activity, and reopening shows the preserved tap count stored in `taps` as long as the process remains alive.

## Handling configuration changes

`activity.configuration` provides `orientation`, dp-based reference dimensions (`screenWidthDp`, `screenHeightDp`, `smallestScreenWidthDp`), `density`, `fontScale`, `isNightModeActive`, `locales`, and `layoutDirection`. When configuration changes, `Activity` dispatches `configurationchange`; read `activity.configuration` again inside the listener.

Views do not automatically adapt colors for dark mode. Re-apply colors on `configurationchange`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.setPadding(dp(24), dp(80), dp(24), 0);

  const label = new TextView(activity);
  label.text = 'Follows dark mode';
  root.addView(label);
  activity.setContentView(root);

  const paint = () => {
    const dark = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(dark ? Color.parseColor('#FF121212') : Color.WHITE);
    label.setTextColor(dark ? Color.parseColor('#FFEEEEEE') : Color.parseColor('#FF222222'));
  };
  paint();
  activity.addEventListener('configurationchange', paint);
});
```

**Effect**

- In dark mode, the screen uses a dark gray background with light text; in light mode, white background with dark text.
- Toggling dark mode in system settings dispatches `configurationchange` and updates colors without recreating the activity.

To detect which field changed, compare against the previous `configuration` snapshot:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let last = activity.configuration;
  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.orientation !== last.orientation) console.log('orientation changed', now.orientation);
    if (now.fontScale !== last.fontScale) console.log('fontScale changed', now.fontScale);
    last = now;
  });
});
```

**Effect**: Rotating the screen or changing font size prints the corresponding field change.

Because view sizes and padding in JS are specified in native `px`, if your layout scales sizes by `activity.density` or `activity.configuration.fontScale`, re-apply those sizes inside `configurationchange` when display size or font scale changes.

## Releasing caches on memory warnings

When the system asks the app to trim memory, `application` dispatches [`trimmemory`](../api/trim-memory-event.md) even when no activity exists:

```js
/** @type {Map<string, ArrayBuffer>} */
const cache = new Map();

application.addEventListener('trimmemory', (e) => {
  console.log('trim memory', e.level);
  cache.clear();
});
```

See [`TrimMemoryEvent`](../api/trim-memory-event.md) for possible [`level`](../api/trim-memory-event.md#instance-properties) values. `'uiHidden'` indicates all UI is hidden and is a good time to release UI caches. You can simulate a memory warning from a computer with `adb`:

```bash
adb shell am send-trim-memory com.example.shop RUNNING_LOW
```

## See also

- [How the runtime works](../api/how-it-works.md#activities-come-and-go): process vs. activity lifetimes
- [`application`](../api/application.md): `activitycreate`, `activitydestroy`, `trimmemory`, `activities`, `isForeground`
- [`Activity`](../api/activity.md): lifecycle events, `lifecycleState`, `configuration`, `setContentView()`
- [Handling Back and back gestures](back.md): intercepting Back without closing the activity
- [Avoiding system bars and cutouts](window-insets.md): `insetschange` and window insets
- [Saving user settings](save-settings.md): `application.storage`
