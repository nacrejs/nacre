---
type: concept
---

# How the runtime works

Nacre is a JavaScript runtime on Android. All of an app's logic and interface are determined by one piece of JS code; the runtime executes it and provides Android's views and system capabilities to it as global classes and objects.

What follows applies to every API and isn't repeated on each page.

## How your code is run

**The whole app's JS is one file.** It is bundled into the app at build time. The runtime doesn't load other files while running, so `import` statements in your source must first be combined into one file with a bundler (such as esbuild).

**It runs once when the app's process starts.** A process is the runtime environment the system opens for the app. As soon as the process starts, the runtime runs this file from the top, and at that point there is no interface yet. As long as the process stays alive, the file doesn't run a second time.

**The app doesn't end when the file finishes running.** After the top-level code finishes, the app keeps running, waiting for events, timers, and `Promise` results. Listeners and variables registered at the top level stay valid as long as the process is alive.

**Always strict mode.** Assigning to a read-only property or using an undeclared variable throws, rather than failing silently. You don't need to write `'use strict'` in your source.

**The interface is built on an activity, and the system creates activities.** An activity is a window the system creates for the app, and the app's interface is displayed on it. JS can't create an activity itself. After the system creates one, it dispatches an `activitycreate` event on [`application`](application.md), and the code that builds the interface goes in this event's callback:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  const hello = new TextView();
  hello.text = 'Hello';
  hello.textSize = 24;
  root.addView(hello);
  activity.contentView = root;

  // Content fills the whole screen by default, including under the status bar. Pull it in by the height of the system bars
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**

- After the app launches, `Hello` is shown at the top left of the screen, below the status bar.
- Every app starts with these lines.

The top level is the place for things that don't involve the interface: reading app information, reading local storage, sending network requests, registering listeners. For what each line in the callback means, see [`Activity`](activity.md), [`LinearLayout`](linear-layout.md), [`TextView`](text-view.md), and [Avoiding system bars and display cutouts](../guides/window-insets.md).

## Activities come and go

An activity's life isn't as long as the app's process:

- **The process comes before activities.** When the top level of the file runs, there are no activities at all. The system creates the first activity only after the file has run, so an `activitycreate` listener registered at the top level always receives it.
- **When activities close, the runtime keeps running.** After the user presses back to close the last activity, timers and network requests carry on until the system ends the process.
- **Opening again creates a new activity, and the file doesn't run again.** While the process is still alive, when the user opens the app again from the home screen, the system creates a new activity and dispatches a new `activitycreate`. So build the interface in `activitycreate`, not just once at the top level.
- **`activitydestroy` is dispatched before an activity is destroyed.** In the callback, the activity and its content are still usable. After the callback ends, the views on the activity become [free](native-classes.md#a-view-is-created-free) again and can be put into the next activity.

For how to write activity lifecycles, the back key, and configuration changes, see the guide [Handling activities and their lifecycle](../guides/activities.md).

## What's available

- The complete JS standard library: `Promise`, `Map`, `JSON`, typed arrays, iterators, and so on
- `console`, [timers](timers.md) (`setTimeout` and others), [`performance`](performance.md), [`crypto`](crypto.md), [`Intl.NumberFormat`](intl.md), [`Intl.DateTimeFormat`](intl-date.md), [`Intl.PluralRules`](intl-plural.md), [`requestAnimationFrame()`](request-animation-frame.md)
- Networking: [`fetch`](fetch.md), [`URL`](url.md), [`WebSocket`](websocket.md)
- [Text, bytes, and deep copies](web-globals.md): `TextEncoder`, `TextDecoder`, `btoa`, `atob`, `structuredClone`
- Events: [`EventTarget`](event-target.md), `addEventListener()`
- Errors: [`DOMException`](dom-exception.md)
- Android native classes: `View`, `TextView`, `LinearLayout`, and so on, using the Java class names directly

The only native classes available are those listed in the [API overview](README.md). Java classes that aren't listed don't exist in JS; reading their names throws `ReferenceError`.

## JS and the interface are on the same thread

JS code, the interface's layout and drawing, and touch handling all run one after another on the same thread. A piece of JS is never interrupted by other code from start to finish.

This arrangement has two direct consequences.

**Changes to the interface take effect immediately.** Assign a property and read it right away, and you get the new value. All changes to the interface in the same piece of code are shown together after the code ends, so the screen never shows a half-changed picture.

**You don't need to deal with concurrency.** Callbacks run one after another, and two callbacks never read and write the same data at the same time.

**Layout results exist only after the system has laid out.** A view's position and size ([`frame`](view/frame.md)) are computed by the system at the next layout. If you read right after changing a view, you still get the result of the previous layout, and before the first layout it is `null`. To do something after layout, listen for the view's [`layoutchange`](view/layoutchange-event.md) event. To know right away how large a view needs to be, use [`measure()`](view/measure.md): it measures on the spot and returns the measured width and height.

### Heavy computation unrelated to the interface

A piece of JS runs continuously from start to finish; during that time the screen doesn't refresh, and touches are handled only after it ends. What's affected is computation that has nothing to do with the interface and takes a long time in a single run, such as parsing a very large piece of data or sorting tens of thousands of records.

Split this kind of computation into small chunks and do it in several passes with a timer, so the screen refreshes as usual between chunks:

```js
/** @type {number[]} */
const items = [];
for (let i = 0; i < 100000; i++) items.push(i);

let sum = 0;
let index = 0;

function step() {
  // Process only 2000 items at a time
  const end = Math.min(index + 2000, items.length);
  for (; index < end; index++) sum += items[index];

  if (index < items.length) {
    setTimeout(step, 0);
  } else {
    console.log('Done', sum);
  }
}
step();
```

**Result**: The 100,000 items are processed in 50 passes, and the console prints `Done 4999950000`.

When many timers are due at the same time, the runtime runs for at most 8 ms in a row and then lets the screen refresh and handles touches, continuing with the rest in the next round. When a single timer callback runs for more than 50 ms, the runtime prints a warning to the console with the actual number of milliseconds:

```
Timer callback blocked the main thread for 83 ms; this frame will drop
```

When you see this warning, split the work in that callback into smaller pieces.

## Time-consuming operations run in the background

Operations such as network requests, file reads and writes, and image decoding are run in the background by the runtime, which hands the result back to JS when they finish. While waiting, JS can keep doing other things, and the interface keeps responding.

These APIs all return a `Promise`:

```js
const res = await fetch('https://httpbin.org/get');
const data = await res.json();
console.log(typeof data);
```

**Result**: After the request completes, the console prints `object`. Between sending the request and getting the result, the interface can be used normally.

## Two kinds of async: Promises and events

| Situation | Form | Examples |
| --- | --- | --- |
| Start once, get one result | `Promise` | `fetch()`, reading a file, decoding an image, one [`animate()`](view/animate.md) |
| Notifications that happen repeatedly | Event | A tap, scrolling, the activity going to the background |

There are no callback parameters, and no `onSuccess` or `onError` properties.

## Events

Every object that can dispatch events uses the same way of writing: `addEventListener(type, callback)` registers a listener, and `removeEventListener(type, callback)` removes it. Under the same event name, registering the same function repeatedly counts only once.

```js
const label = new TextView();
label.text = 'Tap me';
label.addEventListener('click', (e) => {
  console.log(e.type, e.target === label);
});
```

**Effect**: When `label` is in an activity and the user taps it, the console prints `click true`.

Events behave as follows:

- **An event is dispatched only to the object where it happened.** Events aren't passed to the parent view, and there is no capture phase. To know that a view was tapped, register on that view.
- **A view can have listeners added while it is free.** After the view is put in an activity, the listeners start receiving events; take it off and put it back, and the listeners are still there.
- **Most system events run their callbacks after the thing has happened and can't be canceled.** For events caused by the system, such as a tap, scrolling, or the activity going to the background, the runtime waits for the system operation currently in progress to end, then runs the callback. `preventDefault()` has no effect on them and doesn't throw, and the event object's `cancelable` is `false`.
- **A few events are dispatched on the spot.** Those where the system needs JS to give an answer right then (such as `beforeinput` before the text in an [input](edit-text.md) changes, which can be canceled), and those where JS must act at the same moment as the system (such as `activitycreate` and the events that follow keyboard animations), are dispatched at the moment the system does that thing. These events are documented on their own pages.
- **An exception thrown in a listener doesn't affect other listeners and doesn't make the app exit.** The remaining listeners of the same event run as usual. The exception is dispatched as an `error` event on [`application`](application.md); if no listener cancels it, the console prints a log that starts with `Uncaught`.
- **Event names are open.** You can listen for any name on any object. The names the system dispatches are listed in each class's documentation; any other name is a custom event, which fires only when you dispatch it yourself with `dispatchEvent()`. There is no hint when an event name is misspelled; the listener is simply never called.

An event you dispatch yourself with `dispatchEvent()` is synchronous: by the time `dispatchEvent()` returns, all listeners have finished running.

## Native objects

Instances of classes such as `View` and `TextView` represent Android native objects.

- **A view is created free.** `new TextView()` takes no arguments, and at that point there is no native view yet. It is created on that activity once it is put in an activity, and becomes free again when taken off. Properties can be read and written while it is free. See [Native classes](native-classes.md#a-view-is-created-free) for details.
- **No manual release.** An object is reclaimed automatically once nothing references it.
- **Objects in the interface aren't reclaimed.** After being added to a parent view or written as an activity's `contentView`, you don't need to keep another reference.
- **Adding a listener doesn't keep the object alive.** An object that is taken off the interface and not referenced elsewhere is reclaimed, and its listeners disappear with it. So when leaving an activity, you don't need to call `removeEventListener()` one by one.
- **The same native object always corresponds to the same JS object.** So you can compare with `===`, such as `view.parent === root`.
- **A JS class can extend a native class, but only at the JS level.** `class Card extends TextView {}` can be created with `new`, and when it is put in an activity, what the system creates is a plain `TextView`. Methods overridden by the subclass are never called by the system. See [Native classes](native-classes.md#inheritance) for details.

## What happens when you write something wrong

Wrong code gets a clear error rather than silently doing nothing.

- A wrong argument type, a missing required argument, or assigning to a read-only property throws `TypeError`.
- A number outside the allowed range throws `RangeError`, such as `addView(child, { index: -1 })`.
- A wrong view tree throws [`DOMException`](dom-exception.md): adding a view as a child of itself or of its own ancestor is `HierarchyRequestError`, and removing a view that isn't a child is `NotFoundError`.
- Calling a method that needs an activity while the view is free throws `DOMException` with `InvalidStateError`, such as calling `focus()` on a free input; the error is `Failed to execute 'focus': the view is not attached to an activity`, where the name in quotes is the method name.
- An [enum](enums.md) in a method argument with an unrecognized name throws `TypeError`, and the error lists all available names.
- If an argument passes the checks but the system still rejects it, an `Error` is thrown: `name` is the exception name the system gave, and `message` is the reason the system gave. For example, when `AImageDecoder.decodeHeader()` reads a file that doesn't exist, the `Promise` is rejected, and the error's `name` is `'FileNotFoundException'`.
- Uncaught exceptions and unhandled `Promise` rejections don't make the app exit. The runtime prints them to the console and the app keeps running. To handle them in one place, listen for `error` and `unhandledrejection` on [`application`](application.md).

Three cases don't throw:

- A wrong [color](colors.md) only prints a warning, and the property keeps its previous color.
- Writing an unrecognized name to an enum property only prints a warning, and the property keeps its previous value; the warning lists all available names. For example, `layout.orientation = 'diagonal'` prints `[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored`. See [Enums](enums.md).
- A misspelled property name doesn't throw. `label.txet = 'Hi'` just adds an ordinary property to this JS object, and the interface doesn't change. Type checking catches this kind of mistake: after installing `@nacrejs/types`, the editor reports an error on that line and suggests the correct name.

## How passed-in values are converted

When you assign to a property or pass an argument to a method, the value's type doesn't have to be exactly right. The runtime converts it to the expected type, and the result is the result of `Number()`, `Boolean()`, or `String()`:

| Expected type | How it's converted | Examples |
| --- | --- | --- |
| Number | `Number(v)` | `view.paddingStart = '8'` gives 8; `view.paddingEnd = null` gives 0 |
| Integer (index, count) | `Number(v)`, then the fractional part is dropped | `root.addView(child, { index: 1.9 })` inserts at position 1 |
| Boolean | By truthiness, the same as the check in `if (v)` | `1` gives `true`; `'false'` also gives `true`, because a non-empty string is truthy |
| String | `String(v)` | `label.text = 5` gives `'5'` |
| A member of an options object | A value of `undefined` is the same as not writing the member; passing `null` as the whole options is the same as passing an empty object | `{ index: undefined }` is the same as `{}` |

When no valid value can be produced, `TypeError` is thrown:

```js
const view = new View();
view.paddingTop = 12.5;
try {
  // @ts-expect-error Type checking doesn't allow undefined
  view.paddingTop = undefined;
} catch (err) {
  console.log(err instanceof TypeError);
}
console.log(view.paddingTop);
```

**Result**: The console prints `true` first, then `12.5`. `paddingTop` keeps its previous value. `NaN`, `Infinity`, and strings that can't be converted to a number behave the same way.

Four points to note:

- **Assigning `null` to a number property gives 0, without an error.** This is because `Number(null)` is 0. To express "no value", use a property that the documentation says can be `null`.
- **Assigning `null` or `undefined` to a string property that can't be null gives an empty string.** For example, after `label.text = null` it reads back `''`.
- **Enums aren't converted.** Writing an unrecognized name to a property keeps the property's previous value and prints a warning to the console; writing an unrecognized name in a method argument throws `TypeError`. See [Enums](enums.md).
- **Native objects aren't converted.** Passing something else where a view is required throws `TypeError`.

The type definitions (`@nacrejs/types`) are stricter than the runtime: `view.paddingStart = '8'` runs, but type checking reports an error. Write according to the type definitions and pass values of the correct type; the point of the conversion rules is that strings and numbers read from inputs or storage can be used directly without processing.

## The unit of length

All lengths on the screen are in dp, not pixels. How many pixels 1 dp takes on the screen is determined by the device. Times are in milliseconds and angles in degrees. See [Units](units.md).

## See also

- [`application`](application.md): represents the running app, and the events for activities arriving and leaving are on it
- [`Activity`](activity.md): an activity, on which the interface is placed
- [Native classes](native-classes.md): class names, free and attached, inheritance, the four kinds of members
- [Units](units.md)
- [Handling activities and their lifecycle](../guides/activities.md)
