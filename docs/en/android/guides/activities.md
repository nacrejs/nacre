# Handling activities and their lifecycle

This guide covers how to build the interface when an activity arrives, how to do things when an activity goes to the background, comes back to the foreground or is destroyed, and how to handle configuration changes and memory warnings. It uses the [`activitycreate`](../api/application/activitycreate-event.md), [`activitydestroy`](../api/application/activitydestroy-event.md) and [`trimmemory`](../api/application/trimmemory-event.md) events on [`application`](../api/application.md), and the lifecycle events, [`lifecycleState`](../api/activity/lifecyclestate.md) and [`configuration`](../api/activity/configuration.md) on [`Activity`](../api/activity.md).

An activity is a window the system creates for the app, and the interface is placed on it. The app's process and its activities don't live equally long: `main.js` runs only once, when the process starts; activities are created and destroyed by the system, and the runtime keeps running after an activity is closed. These rules are described in [How the runtime works](../api/how-it-works.md#activities-come-and-go); this guide covers how to write code under them.

## Recommended approach

- **Build the interface in the `activitycreate` callback, and finish building it synchronously.** This event is dispatched after the activity is created and before the first frame is drawn, so what you write into [`contentView`](../api/activity/contentview.md) in the callback makes it into the first frame. When the top level of `main.js` runs, there is no activity yet.
- **Subscribe to the activity's events in the `activitycreate` callback.** Lifecycle events that happened before you subscribed are not replayed. Subscribing in this callback means you receive the activity's first `start` and `resume`.
- **Write the code that builds the interface as a function and call it once for each activity that arrives.** When the user closes an activity with back and opens the app again from the home screen, a new activity arrives, and `main.js` doesn't run again. Keep the data the interface needs in JS variables or in local storage, and build the interface again from the data when the new activity arrives.
- **A configuration change doesn't recreate the activity.** After a switch to dark mode or a rotation, the activity is still the same one; read the new `configuration` in [`configurationchange`](../api/activity/configurationchange-event.md) and change the interface yourself.

## A first example

Starting from an empty app: build the interface when the activity arrives, and log in the console when the activity comes and goes and when it goes to the foreground or background.

```js
console.log('main.js ran, number of activities', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;
  const title = new TextView();
  title.text = 'Hello';
  title.textSize = 28;
  root.addView(title);
  activity.contentView = root;

  // The content fills the whole screen by default; shrink it inward by the height of the system bars
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
    root.paddingBottom = insets.systemBars.bottom;
  });

  for (const type of ['start', 'resume', 'pause', 'stop']) {
    activity.addEventListener(type, () => console.log('activity', type));
  }
  console.log('activity created', activity.lifecycleState, application.activities.length);
});

application.addEventListener('activitydestroy', (e) => {
  console.log('activity about to be destroyed, is the content still there', e.activity.contentView !== null);
});
```

**Effect**

- The console first prints `main.js ran, number of activities 0`.
- The activity appears, with "Hello" below the status bar. The console prints `activity created created 1`, then `activity start` and `activity resume`.
- Switching to another app prints `activity pause` and `activity stop`; switching back prints `activity start` and `activity resume`.
- Closing the activity with the back button prints `activity about to be destroyed, is the content still there true`.

## Knowing when the activity goes to the background and returns to the foreground

An activity has four lifecycle events:

| Event | When it is dispatched |
| --- | --- |
| [`start`](../api/activity/start-event.md) | The activity has become visible |
| [`resume`](../api/activity/resume-event.md) | The activity is in front and can receive the user's input |
| [`pause`](../api/activity/pause-event.md) | The activity has left the front |
| [`stop`](../api/activity/stop-event.md) | The activity is no longer visible |

For things that should happen only while the activity is in the foreground (refreshing data, running animations, polling), start them in `resume` and stop them in `pause`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const clock = new TextView();
  clock.textSize = 24;
  activity.contentView = clock;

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

**Effect**: While the activity is in front, the time updates once a second. When you switch to another app the timer stops, and when you switch back it refreshes immediately and then goes on updating every second.

The order measured on a Pixel 6 (Android 17):

| What happens | Events the activity receives |
| --- | --- |
| The activity is created and shown | `start`, `resume` |
| Switching to another app (for example the browser was opened with [`openURL()`](../api/application/openurl.md)) | `pause`, `stop` |
| Switching back | `start`, `resume` |
| The app is opened by a link while in the foreground | `pause`, `resume`, with `openurl` on `application` between the two |
| Closing the activity with the back button | `pause`, `stop`; `stop` arrives after `activitydestroy` |

These four events can't be canceled, and the callback runs a little after the thing happened. Reading [`lifecycleState`](../api/activity/lifecyclestate.md) in a callback gives the state at that moment, which may already have moved on: when the activity is closed, reading it in the `stop` callback gives `'destroyed'`. So to decide "is it in the foreground now", read `lifecycleState` instead of remembering which event arrived last.

> **Note**: Events that happened before you subscribed are not replayed. If you subscribe to `resume` some time after `activitycreate` and the activity is already in the foreground by then, you don't receive it until the next time the activity returns to the foreground.

## Saving data when leaving the activity

Save what the user is editing in `pause`. The activity receives `pause` both when the user switches to another app and when they close the activity with back:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const field = new EditText();
  field.hint = 'Write something';
  const saved = application.storage.get('draft');
  if (typeof saved === 'string') field.text = saved;
  activity.contentView = field;

  activity.addEventListener('pause', () => {
    application.storage.set('draft', field.text);
  });
});
```

**Effect**: Type some text in the input field, close the activity with the back button, and open the app again from the home screen: the input field of the new activity still has that text.

The callback uses the variable `field`, not `activity.contentView`: after the activity is destroyed `contentView` reads `null`, and when an activity is closed, lifecycle events may arrive after the destruction (`stop` does). The view itself is still there, and the last text can be read.

## When the activity is destroyed

When an activity is about to be destroyed, [`activitydestroy`](../api/application/activitydestroy-event.md) is dispatched on `application`. It is dispatched at the moment the system destroys the activity; in the callback the activity and its content are still usable, and it is still in [`application.activities`](../api/application/activities.md).

After `activitydestroy` has been dispatched:

- The activity is removed from [`application.activities`](../api/application/activities.md).
- Its former content becomes a [free](../api/native-classes.md#a-view-is-created-free) view again. The tree in JS stays as it was, and can be put into another activity.
- The activity's `contentView` reads `null`. Writing a view to it throws a `DOMException` whose `name` is `InvalidStateError`.
- An [`animate()`](../api/view/animate.md) running on the activity resolves with `false`.
- Events subscribed on the activity from then on never arrive.

When an activity gets destroyed:

- The user closes it with the back button or the back gesture while [`handlesBack`](../api/activity/handlesback.md) is `false`. From Android 12, pressing back in an app opened from the home screen moves it to the background and the activity isn't destroyed.
- With "Don't keep activities" turned on in the developer options, the activity is destroyed when you switch to another app. You can turn it on when testing "close the activity and open it again".

## Closing the activity and moving it to the background

The activity's [`finish()`](../api/activity/finish.md) closes it; [`moveTaskToBack()`](../api/activity/movetasktoback.md) moves the app to the background without closing the activity:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  const close = new TextView();
  close.text = 'Close the activity';
  close.textSize = 20;
  close.addEventListener('click', () => activity.finish());

  const away = new TextView();
  away.text = 'Move to the background';
  away.textSize = 20;
  away.addEventListener('click', () => {
    activity.moveTaskToBack();
  });

  root.addView(close);
  root.addView(away);
  activity.contentView = root;
});
```

**Result**

- Tapping "Close the activity" closes it, and `application` dispatches `activitydestroy`. Opening the app again from the home screen brings a new activity, with a new `activitycreate`.
- Tapping "Move to the background" goes to the home screen without closing the activity, and [`lifecycleState`](../api/activity/lifecyclestate.md) becomes `'created'`. Opening the app again from the home screen returns to the same activity, which dispatches `start` and `resume`.

After `finish()`, the app is still in the recent apps; to remove that entry too, use [`finishAndRemoveTask()`](../api/activity/finishandremovetask.md). Without options, `moveTaskToBack()` only works on the first activity of its task, which is the only one when the app has a single activity. Calling any of the three after the activity is destroyed throws `InvalidStateError`.

## Opening again after the activity is closed

After the last activity is closed, the runtime keeps running: timers still fire, network requests still proceed, and `application.activities` is an empty array. When the user opens the app again, the system creates a new activity and a new `activitycreate` is dispatched; `main.js` doesn't run again. The new activity's `contentView` is `null`.

It is recommended to write the interface-building as a function that is called once as each activity arrives:

```js
let taps = 0;

/** @param {Activity} activity */
function buildUI(activity) {
  const button = new TextView();
  button.textSize = 24;
  button.text = taps === 0 ? 'Tap me' : 'Tapped ' + taps + ' times';
  button.addEventListener('click', () => {
    taps++;
    button.text = 'Tapped ' + taps + ' times';
  });
  activity.contentView = button;
}

application.addEventListener('activitycreate', (e) => buildUI(e.activity));
```

**Effect**: After tapping a few times, close the activity and open it again: the new activity still shows "Tapped N times". The tap count is kept in the JS variable `taps`, which stays as long as the system hasn't ended the process.

Another way is to put the same view tree into each new activity: create the views once at the top level, and write `activity.contentView = root` in `activitycreate`. When the previous activity was destroyed, this tree became free again; after it is put into the new activity it is rebuilt on the new activity, the listeners added on the old activity still receive taps, and the data in the JS variables is all still there. The cost is that these views also stay in memory while there is no activity. A view can be on only one activity at a time: writing a view that is already on another activity as `contentView` moves it over from that activity.

## Handling configuration changes

An activity's configuration ([`Configuration`](../api/configuration.md)) includes the screen orientation, the activity's width and height, the [density](../api/configuration/density.md), the system's font size, dark mode, the language and the writing direction. Reading `activity.configuration` gives a new snapshot each time. When the configuration changes, `configurationchange` is dispatched on the activity; the event doesn't carry the new value, so read `configuration` again in the callback.

Views are created without the system theme's styles, and in dark mode the system doesn't change the views' colors for you. To change colors with dark mode:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.paddingStart = 24;
  root.paddingTop = 80;
  const label = new TextView();
  label.text = 'Colors follow dark mode';
  root.addView(label);
  activity.contentView = root;

  const paint = () => {
    const dark = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(dark ? '#121212' : '#ffffff');
    label.textColor = dark ? '#eeeeee' : '#222222';
  };
  paint();
  activity.addEventListener('configurationchange', paint);
});
```

**Effect**

- When the system is in dark mode, the activity has a dark gray background and light text; in light mode it has a white background and dark text.
- Switching dark mode in the system settings dispatches `configurationchange` on the activity, `isNightModeActive` changes with it, and the interface switches to the other set of colors. The activity isn't recreated, and `lifecycleState` is still `'resumed'`.

The activity isn't recreated on any configuration change: rotating, changing the font size, changing the language and changing the display size all only dispatch `configurationchange`.

The event only says "it changed", not which item changed. To know which one, keep the previous snapshot and compare:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let last = activity.configuration;
  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.orientation !== last.orientation) console.log('orientation changed', now.orientation);
    if (now.fontScale !== last.fontScale) console.log('font size changed', now.fontScale);
    last = now;
  });
});
```

**Effect**: Rotating the screen prints `orientation changed landscape`; changing the font size in the system settings prints `font size changed` and the new multiplier.

After the display size or font size is changed, the runtime hands the dp and text sizes written on views to the system again with the new values, and your code doesn't need to handle it, see [Units](../api/units.md#when-the-user-changes-the-display-size). After the activity's width and height change (rotation, split screen), the views' positions and sizes are recalculated at the next layout; to change the layout accordingly, listen for the view's [`layoutchange`](../api/view/layoutchange-event.md).

## Releasing caches on a memory warning

When the system wants the app to release memory, [`trimmemory`](../api/application/trimmemory-event.md) is dispatched on `application`. It concerns the whole app and arrives even when there is no activity:

```js
/** @type {Map<string, ArrayBuffer>} */
const cache = new Map();

application.addEventListener('trimmemory', (e) => {
  console.log('memory warning', e.level);
  cache.clear();
});
```

**Effect**: On a Pixel 6 (Android 17), when the app opens the browser and none of its own interface is visible, the console prints `memory warning uiHidden`; after the last activity is closed with back, it prints `memory warning background`.

[`level`](../api/trim-memory-event/level.md) says how tight memory is; for the values see [`TrimMemoryEvent`](../api/trim-memory-event.md). `'uiHidden'` means none of the app's interface is visible, and this is a good time to release caches used only by the interface (decoded images, list data) and fetch them again as needed when the app returns to the foreground. From Android 14, the system generally sends only `'uiHidden'` and `'background'`.

On a computer, you can send the app a memory warning with adb to try whether the listener works:

```bash
adb shell am send-trim-memory com.example.shop RUNNING_LOW
```

**Effect**: The console prints `memory warning runningLow`. After a process has received one level, the system rejects sending the same level or a lower one.

## See also

- [How the runtime works](../api/how-it-works.md#activities-come-and-go): how long the process and the activities each live
- [`application`](../api/application.md): `activitycreate`, `activitydestroy`, `trimmemory`, `activities`
- [`Activity`](../api/activity.md): the activity's lifecycle events, `lifecycleState`, `configuration`, `contentView`
- [`Configuration`](../api/configuration.md): which values the configuration has
- [Handling the back button and the back gesture](back.md): let JS take over back so the activity isn't closed
- [Avoiding the system bars and the display cutout](window-insets.md): `windowinsetschange` and window insets
- [Saving user settings](save-settings.md): `application.storage`
