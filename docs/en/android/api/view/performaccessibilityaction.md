---
type: reference
native: "android.view.View#performAccessibilityAction"
---

# `View`: `performAccessibilityAction()` method

The **`performAccessibilityAction()`** method performs a standard screen reader (TalkBack) action on the view from code, the same as when a screen reader user does it: it first dispatches the [`accessibilityaction`](accessibilityaction-event.md) event, and if no listener cancels it, the system then does the default step of the action. It means the same as `element.click()` on the web: do from code what the user would do, and listeners still receive the event.

## Syntax

```
performAccessibilityAction(action)
performAccessibilityAction(action, arguments)
```

### Parameters

**`action`**

The name of a standard action, a string: one of the names in the table of [`accessibilityActions`](accessibilityactions.md#value), such as `'click'` or `'accessibilityFocus'`. It is converted as a string (`String()`) first.

Custom actions can't be performed this way: `{ custom: 'delete' }` converted to a string isn't a name in the table, and throws `TypeError`.

**`arguments`**

The arguments the action carries, an object; optional. Only actions that take arguments look at it, with the members listed in [`AccessibilityActionEvent.arguments`](../accessibility-action-event/arguments.md); other actions ignore what is in it. `null` or `undefined` is the same as leaving it out.

| Action | Required | Optional |
| --- | --- | --- |
| `'setProgress'` | `value` | |
| `'setText'` | `text` (`null` is the empty string) | |
| `'setSelection'` | | `start`, `end`: both or neither; neither removes the selection |
| `'scrollToPosition'` | `row` | `column` |
| `'moveWindow'` | `x`, `y` (dp) | |
| `'nextAtMovementGranularity'`, `'previousAtMovementGranularity'` | `granularity` | `extendSelection`, defaults to `false` |
| `'nextHtmlElement'`, `'previousHtmlElement'` | `element` | |
| `'scrollInDirection'` | `direction` | |
| `'pressAndHold'` | | `duration` (milliseconds) |
| The six scroll actions | | `amount`. Android 15 and later only; ignored on older systems |

Numbers are converted with `Number()`, and rows, columns, indices and milliseconds are then truncated toward zero; names (`granularity`, `direction`) are converted as strings first.

### Return value

A boolean: whether the action was performed.

- A listener called `preventDefault()`: returns `true`, and the system doesn't do the default step.
- Not canceled: the system does the default step, and it returns `true` if that succeeded, or `false` if this view can't do it.

What the default step is for a few common actions:

| Action | Default step |
| --- | --- |
| `'click'` | On a tappable view, dispatches [`click`](click-event.md) and returns `true`; on a view that can't be tapped, returns `false` |
| `'longClick'` | On a view that can be long-pressed, dispatches [`longclick`](longclick-event.md) and returns `true`; otherwise returns `false` |
| `'accessibilityFocus'` | While the screen reader is on, moves the screen reader's focus to this view and returns `true`; while the screen reader is off, returns `false` |
| `'clearAccessibilityFocus'` | When the screen reader's focus is on this view, removes it and returns `true` |

| `'setText'`, `'setSelection'` | On an editable input field ([`EditText`](../edit-text.md)), changes the text or the selection and returns `true`; on text that can't be edited, returns `false` |

Other actions follow the view's own behavior on Android; for actions the view doesn't do, it returns `false`. For example, `'setProgress'` on an ordinary view has no default step: a listener does it and calls `preventDefault()`.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'performAccessibilityAction' on 'View': 1 argument required, but only 0 present.`
- The name isn't recognized; all the names available on this version of the system are listed: `performAccessibilityAction has no value "clik"; expected one of: accessibilityFocus / clearAccessibilityFocus / …`
- `arguments` isn't an object: `performAccessibilityAction: arguments: expected an object, got 5`
- A required member is missing: `performAccessibilityAction: arguments.value is required for "setProgress"`
- A number doesn't convert to a finite number: `performAccessibilityAction: arguments.value: expected a finite number, got "abc"`
- `setSelection` with only one of `start` and `end`: `performAccessibilityAction: arguments.start and arguments.end are both given or both left out`
- An unrecognized `granularity` or `direction` name: `performAccessibilityAction: arguments.granularity has no value "letter"; expected one of: character / word / line / paragraph / page`

**`RangeError`**

- A negative row, column, number of milliseconds or scroll amount: `performAccessibilityAction: arguments.row: -1 is negative`
- A negative index for `setSelection`: `performAccessibilityAction: -1, 2 has a negative index`
- `start` after `end` for `setSelection`: `performAccessibilityAction: start 3 is after end 1`

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'performAccessibilityAction': the view is not attached to an activity`. When the name or the arguments are wrong, the `TypeError` or `RangeError` above is thrown first.

## Description

- `accessibilityaction` is dispatched on the spot at the call: before `performAccessibilityAction()` returns, the listeners have already run. If a listener changes a state such as [`accessibilityChecked`](accessibilitychecked.md), it already has the new value when the call returns.
- `click` and `longclick` aren't dispatched on the spot: their listeners run only after the call returns and the current code finishes. The same as [`performClick()`](performclick.md).
- The event is dispatched whether or not the view can do the action.
- If no listener cancels `'nextAtMovementGranularity'` or `'previousAtMovementGranularity'` while the screen reader is off, Android's default step throws `IllegalStateException` (`Accessibility off. Did you forget to check that?`).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const send = new TextView();
  send.text = 'Send';
  send.addEventListener('accessibilityaction', (ev) => console.log('Action', ev.action));
  send.addEventListener('click', () => console.log('Tapped'));
  e.activity.contentView = send;
  console.log(send.performAccessibilityAction('click'));
});
```

**Result**: The console prints `Action click`, `true` and `Tapped`, in that order.

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText();
  e.activity.contentView = field;
  console.log(field.performAccessibilityAction('setText', { text: 'Hello' }), field.text);
});
```

**Result**: The console prints `true Hello`: the same as a screen reader user changing the text in the field.

## Corresponding Android API

`View.performAccessibilityAction(int action, Bundle arguments)`. `AccessibilityNodeInfo.ACTION_CLICK` is written `'click'`, and the others likewise. Java's `Bundle` is a plain object here; for its keys see [`AccessibilityActionEvent.arguments`](../accessibility-action-event/arguments.md#corresponding-android-api):

| Java | JS |
| --- | --- |
| `Bundle b = new Bundle(); b.putFloat(ACTION_ARGUMENT_PROGRESS_VALUE, 6f);`<br>`view.performAccessibilityAction(ACTION_SET_PROGRESS, b)` | `view.performAccessibilityAction('setProgress', { value: 6 })` |

## See also

- [`accessibilityaction`](accessibilityaction-event.md)
- [`accessibilityActions`](accessibilityactions.md): which actions the screen reader offers on the view
- [`performClick()`](performclick.md): dispatches only `click`
