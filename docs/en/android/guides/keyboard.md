# Move the UI with the keyboard

When a text field takes focus, the keyboard slides up from the bottom of the screen and covers the lower part of the activity. This guide shows how to keep the text field and the buttons next to it from being covered: what the system does by default, how to move the content yourself instead, how to follow the keyboard's animation frame by frame, and a few changes that have no animation. It involves [`softInputAdjust`](../api/activity/softinputadjust.md) and [`windowInsets`](../api/activity/windowinsets.md) of [`Activity`](../api/activity.md), and the four keyboard animation events.

The space the keyboard takes is expressed as window insets. Window insets are the widths along the four edges of a window that system elements take up, in dp: the status bar takes the top edge, the navigation bar takes the bottom edge, and the keyboard takes the bottom edge too. The part the keyboard takes is in `activity.windowInsets.ime`, and when the keyboard is hidden all four edges are 0. For how to handle the status bar and navigation bar, see [Stay clear of system bars and the display cutout](window-insets.md).

## Recommended approach

- **Write `activity.softInputAdjust = 'resize'` and move the content yourself.** By default the system pushes the whole activity up, only until the line with the cursor is visible, so the lower half of the text field and the buttons below it are still under the keyboard.
- **Move with the animation, frame by frame.** Listen to `windowinsetsanimationprogress` and read each frame's keyboard height from the event's `windowInsets`, not from `activity.windowInsets`.
- **Follow `windowinsetschange` for changes without animation.** For changes such as switching to an emoji panel, the system plays no animation and only fires `windowinsetschange`. While an animation is in progress (between `windowinsetsanimationprepare` and `windowinsetsanimationend`), do not move according to it.
- **Read `activity.windowInsets` once more after `windowinsetsanimationend`.** When the keyboard is hidden with the back gesture and the user gives up halfway, the keyboard is back after `end`.

## First example

Starting from a blank app, build a chat screen: messages above, and an input bar at the very bottom. When the keyboard slides up or hides, the input bar moves along with it, staying attached to the keyboard.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  // 1. The system does not push the activity; the code below moves the input bar
  activity.softInputAdjust = 'resize';

  const root = new LinearLayout();
  root.orientation = 'vertical';

  const messages = new TextView();
  messages.text = 'Chat history goes here';
  messages.paddingStart = 16;
  messages.layout = { width: 'matchParent', height: 0, weight: 1 };

  const bar = new EditText();
  bar.hint = 'Say something';
  bar.isMultiline = false;
  bar.background = new ColorDrawable('#f2f3f5');
  bar.paddingStart = 16;
  bar.paddingEnd = 16;
  bar.layout = { width: 'matchParent', height: 56 };

  root.addView(messages);
  root.addView(bar);
  activity.contentView = root;

  // 2. Lay out according to the window insets: stay clear of the status bar and navigation bar; move the input bar up by however much the keyboard is taller than the navigation bar
  /** @param {WindowInsets} insets */
  function place(insets) {
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
    bar.translationY = -Math.max(0, insets.ime.bottom - insets.systemBars.bottom);
  }

  // 3. While the keyboard animation is in progress, lay out from each frame's event
  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => {
    animating = true;
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) place(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
    const insets = activity.windowInsets;
    if (insets !== null) place(insets);
  });

  // 4. Changes without animation: the activity just appeared, switching to an emoji panel
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null || animating) return;
    place(insets);
  });
});
```

**Effect**

- The activity shows messages above and a light gray input bar at the very bottom, above the navigation bar.
- Tapping the input bar makes the keyboard slide up from the bottom, and the input bar moves up with it, attached to the keyboard on every frame.
- When the keyboard hides, the input bar goes back to the bottom with it.
- When switching to an emoji panel makes the keyboard taller, the input bar moves to the new height.

The same approach (`softInputAdjust` is `'resize'`, and in `windowinsetsanimationprogress` the input bar at the very bottom is moved up by `ime.bottom - systemBars.bottom`) was measured on a Pixel 6 (Android 17): on every frame while the keyboard slides up and hides, the lower edge of the input bar is less than 1 pixel from the upper edge of the keyboard.

Four points:

- After `softInputAdjust` is written as `'resize'`, the system does not push the activity and the size of the activity does not change; only the window insets change. The content has to be moved by code.
- Each frame's event fires on the spot, so properties changed in the listener are drawn together with the keyboard in that frame.
- This uses [`translationY`](../api/view/translationy.md) to move the input bar: it shifts only where it is drawn, without laying out again. After the input bar moves up, it covers the bottom part of the message area. To make the message area shrink with it so the last message stays visible, change `root.paddingBottom` instead of `translationY`, and write `place()` as `root.paddingBottom = Math.max(insets.ime.bottom, insets.systemBars.bottom)`. This version lays out again on every frame.
- When the activity first appears there is no keyboard animation, and the first layout comes from `windowinsetschange`.

## What the system does by default

`softInputAdjust` decides whether the system pushes the activity when the keyboard slides up:

| Value | What the system does |
| --- | --- |
| `'unspecified'` | The default. The system chooses: with a visible, scrollable container in the activity it acts as `'resize'`, without one it acts as `'pan'` |
| `'pan'` | Pushes the whole activity up until the cursor of the focused text field is visible |
| `'resize'` | Does not push, and the size of the activity does not change. Only the window insets change |
| `'nothing'` | Does not push. The window insets change all the same |

With all four values, the keyboard animation events and `windowinsetschange` fire as usual.

Measured on a Pixel 6 (Android 17), when the text field at the very bottom of an activity with no scrollable container took focus:

| `softInputAdjust` | The whole activity | The text field at the very bottom |
| --- | --- | --- |
| `'unspecified'`, `'pan'` | Pushed up by 287.2 dp | Its top edge reached 539 dp and the top edge of the keyboard was at 568 dp, so the lower half of the text field was still under the keyboard |
| `'resize'`, `'nothing'` | Does not move | Does not move, entirely under the keyboard |

So `'pan'` only guarantees that the line with the cursor is visible. The border around the text field and the Send button below it are still under the keyboard. To make the whole input bar visible, write `'resize'` and move it yourself.

When the activity has a scrollable container, `'unspecified'` acts as `'resize'`, the system does not push the activity, and the text field may be completely covered by the keyboard.

## Read how tall the keyboard is

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('The keyboard takes ' + insets.ime.bottom + ' dp at the bottom');
  });
});
```

**Effect**: After the keyboard slides up or hides, the console prints the height the keyboard takes; when hidden it is `0`. On a Pixel 6 (Android 17) with Gboard, it is about 346.29 dp when the keyboard is up.

- `ime.bottom` includes the part of the navigation bar: while the keyboard is up, it is larger than `systemBars.bottom`, and the excess is the part of the content area the keyboard covers.
- `activity.windowInsets` is `null` before the activity's window has appeared (in `activitycreate`) and after the activity is destroyed, so check for `null` first.
- `windowinsetschange` fires on the spot.

## Following the keyboard animation frame by frame

When the keyboard slides up or hides, these events fire on the activity in order:

| Order | Event | At this point |
| --- | --- | --- |
| 1 | [`windowinsetsanimationprepare`](../api/activity/windowinsetsanimationprepare-event.md) | The animation is about to start. Reading `activity.windowInsets` still gives the value at the start |
| 2 | [`windowinsetschange`](../api/activity/windowinsetschange-event.md) | `activity.windowInsets` is already the value at the end |
| 3 | [`windowinsetsanimationstart`](../api/activity/windowinsetsanimationstart-event.md) | The animation starts. `lowerBound` and `upperBound` of the animation object now have values |
| 4 | [`windowinsetsanimationprogress`](../api/activity/windowinsetsanimationprogress-event.md) | Once per frame. The event's `windowInsets` is this frame's value |
| 5 | [`windowinsetsanimationend`](../api/activity/windowinsetsanimationend-event.md) | The animation ends |

All four animation events fire on the spot and cannot be canceled. From step 2 on, `activity.windowInsets` stays at the value at the end, so while the animation is in progress each frame's value can only be read from the `windowInsets` of `windowinsetsanimationprogress`. Code that moves according to `windowinsetschange` must skip the one that happens while the animation is in progress, otherwise the content jumps to the end position on the first frame.

The [`WindowInsetsAnimation`](../api/window-insets-animation.md) carried by each event describes this animation, and the same animation is the same object across the events:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const a = ev.animation;
    if (a === null || !a.types.includes('ime')) return;
    const height = a.upperBound === null ? 0 : a.upperBound.bottom;
    console.log('Keyboard animation', a.duration, height);
  });
});
```

**Effect**: When the keyboard slides up or hides, the console prints the duration of the animation (in milliseconds) and the height of the keyboard (in dp). On a Pixel 6 (Android 17) with Gboard, both showing and hiding last 285, and the height is about 346.29 in both.

Measured on a Pixel 6 (Android 17):

- Both showing and hiding take 285 milliseconds, `windowinsetsanimationprogress` fires 26 to 28 times, and consecutive events are 11 to 18 milliseconds apart.
- When hiding, `lowerBound.bottom` is also 0 and `upperBound.bottom` is also the height of the keyboard; they are not swapped.
- Each frame's `ime.bottom` equals `lowerBound.bottom + (upperBound.bottom - lowerBound.bottom) * interpolatedFraction`, within 1 dp.

## Changes without animation

Some changes get no animation from the system: only `windowinsetschange` fires, and none of the four animation events. Measured on a Pixel 6 (Android 17) with Gboard:

- Switching to the emoji panel: `ime.bottom` goes straight from 346.3 dp to 470.1 dp. Switching back to the letter keyboard does the reverse.
- Expanding the emoji panel: it fires about every 10 milliseconds, and `ime.bottom` goes step by step from 441.5 dp to 547.4 dp.
- Switching between Chinese and English in the same keyboard: the height of the keyboard does not change, and no event fires.

So besides the animation events, also listen to `windowinsetschange`, as in the first example.

## Hiding the keyboard with the back gesture

When the user swipes the back gesture from the edge of the screen, the keyboard goes down with the finger. The four animation events fire then too, and the animation object's `duration` is `null`, because it follows the finger and has no fixed duration. On a Pixel 6 (Android 17) 56 to 84 frames were measured.

When the user gives up halfway and the keyboard goes back to where it was:

- `windowinsetsanimationend` still fires, and the animation object's `fraction` is 1.
- Right after it, one `windowinsetschange` fires, and `ime.bottom` goes back to the height of the keyboard. The keyboard coming back has no animation.

So seeing `end` does not mean the keyboard is hidden. In the `end` listener, read `activity.windowInsets` once and lay out according to it, as the first example does.

## Rotating the screen while the keyboard is up

Measured on a Pixel 6 (Android 17) with Gboard:

- When rotating to landscape, Gboard fills the whole screen and does not take any window insets: `ime.bottom` is 0. The keyboard animation still fires, lasting 200 milliseconds, with `upperBound.bottom` at 0.
- When rotating back to portrait, three `windowinsetschange` events fire within 100 milliseconds, with `ime.bottom` at 482.3, 0, and 346.3 dp in turn, and then the keyboard slides up as usual (285 milliseconds).

The two middle values are given by the system, and content that moves according to them jumps for a moment.

## Showing and hiding the keyboard

The keyboard follows the focus of the text field:

- When the user taps a text field, or code calls [`focus()`](../api/view/focus.md), the keyboard slides up.
- When code calls [`blur()`](../api/view/blur.md), the keyboard hides.

If you do not want the system keyboard to slide up when focus is taken, write the text field's [`showSoftInputOnFocus`](../api/edit-text/showsoftinputonfocus.md) as `false`. For details see [Build a text field](text-input.md#take-focus-and-hide-the-keyboard-from-code).

## See also

- [`Activity`](../api/activity.md): `softInputAdjust`, `windowInsets`, and these events
- [`WindowInsetsAnimation`](../api/window-insets-animation.md): one keyboard animation
- [`WindowInsetsAnimationEvent`](../api/window-insets-animation-event.md), [`WindowInsetsAnimationProgressEvent`](../api/window-insets-animation-progress-event.md): the event objects of the animation events
- [`WindowInsets`](../api/window-insets.md): window insets
- [Stay clear of system bars and the display cutout](window-insets.md): the status bar and navigation bar
- [Build a text field](text-input.md)
