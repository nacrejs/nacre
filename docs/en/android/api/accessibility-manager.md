---
type: reference
native: android.view.accessibility.AccessibilityManager
status: partial
---

# `AccessibilityManager`

**`AccessibilityManager`** represents the state of the accessibility services on the phone and the user's accessibility settings: whether the screen reader (TalkBack) is on, whether any other accessibility service is on, how long the interface should stay up when the user has asked for more time in the accessibility settings, what the screen reader's focus box looks like, and whether the user asked for audio description or turned on high contrast text. There is one for the whole app, available from [`application.accessibilityManager`](application.md#instance-properties).

An accessibility service is a program in the system that helps the user operate the phone. The screen reader is the most common one: it reads out what is on the screen, for users who can't see the screen well.

**Inheritance**: `EventTarget` → `AccessibilityManager`

For how to give views the names and states the screen reader reads out, see the guide [Make the screen reader read your interface correctly](../guides/accessibility.md).

## Constructor

It can't be created with `new`. `new AccessibilityManager()` throws `TypeError`. Use [`application.accessibilityManager`](application.md#instance-properties); every read returns the same object.

## Instance properties

Whether accessibility services are on:

| Property | Description |
| --- | --- |
| [`isEnabled`](accessibility-manager/isenabled.md) <small>read-only</small> | Whether any accessibility service is on |
| [`isTouchExplorationEnabled`](accessibility-manager/istouchexplorationenabled.md) <small>read-only</small> | Whether "touch exploration" is on: `true` while the screen reader is on |

The user's accessibility settings. Properties that only exist from a later Android are missing on older systems (`'x' in manager` is `false`):

| Property | Description |
| --- | --- |
| [`accessibilityFocusColor`](accessibility-manager/accessibilityfocuscolor.md) <small>read-only</small> | The 32-bit ARGB focus highlight color integer. From Android 12 |
| [`accessibilityFocusStrokeWidth`](accessibility-manager/accessibilityfocusstrokewidth.md) <small>read-only</small> | How thick the line of the screen reader's focus box is, in `px`. From Android 12 |
| [`isAudioDescriptionRequested`](accessibility-manager/isaudiodescriptionrequested.md) <small>read-only</small> | Whether the user asked for videos to come with audio description by default. From Android 13 |
| [`isHighContrastTextEnabled`](accessibility-manager/ishighcontrasttextenabled.md) <small>read-only</small> | Whether the user turned on high contrast text. From Android 16 |

## Instance methods

| Method | Description |
| --- | --- |
| [`getRecommendedTimeoutMillis()`](accessibility-manager/getrecommendedtimeoutmillis.md) | How long a piece of interface that disappears by itself should stay |
| [`interrupt()`](accessibility-manager/interrupt.md) | Interrupts what the screen reader is reading |

## Events

| Event | Dispatched when |
| --- | --- |
| [`enabledchange`](accessibility-manager/enabledchange-event.md) | `isEnabled` changed |
| [`touchexplorationenabledchange`](accessibility-manager/touchexplorationenabledchange-event.md) | `isTouchExplorationEnabled` changed |
| [`audiodescriptionrequestedchange`](accessibility-manager/audiodescriptionrequestedchange-event.md) | `isAudioDescriptionRequested` changed. From Android 13 |
| [`highcontrasttextenabledchange`](accessibility-manager/highcontrasttextenabledchange-event.md) | `isHighContrastTextEnabled` changed. From Android 16 |

There is no event when the color or thickness of the screen reader's focus box changes: the system doesn't announce it.

## Telling whether the screen reader is on

To tell whether the screen reader is on, look at `isTouchExplorationEnabled`, not `isEnabled`. `isEnabled` is also `true` while another accessibility service such as a password manager is on, and the user is not necessarily using a screen reader.

## Examples

### Stop the auto-advancing carousel while the screen reader is on

Starting from a blank app, stop a carousel that advances every 3 seconds while the screen reader is on, and resume it after the screen reader is turned off.

```js
const manager = application.accessibilityManager;
let timer = 0;

function startCarousel() {
  if (timer !== 0) return;
  timer = setInterval(() => {
    console.log('Next slide');
  }, 3000);
}

function stopCarousel() {
  clearInterval(timer);
  timer = 0;
}

function update() {
  if (manager.isTouchExplorationEnabled) stopCarousel();
  else startCarousel();
}

update();
manager.addEventListener('touchexplorationenabledchange', update);
```

**Effect**

- While the screen reader is off, the console prints `Next slide` every 3 seconds.
- After the screen reader is turned on, it stops printing; after the screen reader is turned off, it starts printing again.

When a screen reader such as TalkBack is switched on and off, `isTouchExplorationEnabled` changes and the event arrives.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(AccessibilityManager.class)` | `application.accessibilityManager` |
| `am.isEnabled()` | `am.isEnabled` |
| `am.isTouchExplorationEnabled()` | `am.isTouchExplorationEnabled` |
| `am.addAccessibilityStateChangeListener(l)` | `am.addEventListener('enabledchange', …)` |
| `am.addTouchExplorationStateChangeListener(l)` | `am.addEventListener('touchexplorationenabledchange', …)` |
| `am.getRecommendedTimeoutMillis(3000, FLAG_CONTENT_TEXT \| FLAG_CONTENT_CONTROLS)` | `am.getRecommendedTimeoutMillis(3000, ['text', 'controls'])` |
| `am.interrupt()` | `am.interrupt()` |
| `am.getAccessibilityFocusColor()` | `am.accessibilityFocusColor` (32-bit ARGB integer) |
| `am.getAccessibilityFocusStrokeWidth()` | `am.accessibilityFocusStrokeWidth` (`px`) |
| `am.isAudioDescriptionRequested()` | `am.isAudioDescriptionRequested` |
| `am.addAudioDescriptionRequestedChangeListener(executor, l)` | `am.addEventListener('audiodescriptionrequestedchange', …)` |
| `am.isHighContrastTextEnabled()` | `am.isHighContrastTextEnabled` |
| `am.addHighContrastTextStateChangeListener(executor, l)` | `am.addEventListener('highcontrasttextenabledchange', …)` |

## See also

- [Make the screen reader read your interface correctly](../guides/accessibility.md)
- [`Application`](application.md): `accessibilityManager` is attached to it
