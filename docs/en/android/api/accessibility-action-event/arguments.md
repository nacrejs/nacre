---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `AccessibilityActionEvent`: `arguments` property

The **`arguments`** property holds the arguments an action carries: which value the screen reader (TalkBack) wants the view set to, what text to change it to, which row to scroll to. Only the standard actions in the table below carry arguments.

## Value

A frozen object, or `null`.

| Action | Members of `arguments` |
| --- | --- |
| `'setProgress'` | `value`: the new value, in the same units as [`accessibilityRangeInfo`](../view.md#instance-properties) |
| `'setText'` | `text`: the new text |
| `'setSelection'` | `start`, `end`: the selected part, UTF-16 indices, `end` not included. Both `null` removes the selection |
| `'scrollToPosition'` | `row`, `column`: which row and column to scroll to, counted from 0 |
| `'moveWindow'` | `x`, `y`: where on the screen to move the window, in native pixels (`px`) |
| `'nextAtMovementGranularity'`, `'previousAtMovementGranularity'` | `granularity`: what to move by, `'character'`, `'word'`, `'line'`, `'paragraph'`, `'page'`; `extendSelection`: whether to select along the way, a boolean |
| `'nextHtmlElement'`, `'previousHtmlElement'` | `element`: which kind of web element to jump to, such as `'BUTTON'` |
| `'scrollInDirection'` | `direction`: which way to scroll, `'backward'`, `'forward'`, `'left'`, `'up'`, `'right'`, `'down'`. The action exists from Android 14 |
| `'pressAndHold'` | `duration`: how long to hold, in milliseconds |
| `'scrollForward'`, `'scrollBackward'`, `'scrollUp'`, `'scrollDown'`, `'scrollLeft'`, `'scrollRight'` | `amount`: how far to scroll, as a multiple of the visible area, `1` being one screenful. Carried from Android 15; on older systems these six actions have `arguments` `null` |

- Read-only. Assigning to it throws `TypeError`.
- For the actions in the table, `arguments` is always an object with all the members listed; a member the screen reader didn't give is `null` (`extendSelection` not given is `false`, `text` not given is `''`).
- For the other standard actions and for custom actions, `arguments` is `null`.
- Created with [`new`](constructor.md), it is a frozen copy of the `options.arguments` passed in; not given, it is `null`.
- When code calls [`performAccessibilityAction()`](../view.md#instance-methods), it is the arguments passed in, tidied up as in the table.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const amount = new View(e.activity);
  amount.layoutParams = new LayoutParams(200, 40);
  amount.contentDescription = 'Transfer amount';
  amount.accessibilityRole = 'slider';
  amount.accessibilityRangeInfo = { type: 'int', min: 0, max: 1000, current: 100 };
  amount.accessibilityActions = [{ action: 'setProgress' }];
  amount.addEventListener('accessibilityaction', (ev) => {
    if (ev.action === 'setProgress' && ev.arguments !== null) {
      console.log('set to', ev.arguments.value);
      ev.preventDefault();
    }
  });
  e.activity.setContentView(amount);
});
```

**Effect**: When a screen reader user gives this slider a value directly (500, say), the console prints `set to 500`.

## Corresponding Android API

The `args` of `AccessibilityDelegate.performAccessibilityAction(host, action, args)`, a `Bundle`:

| Java key | JS |
| --- | --- |
| `ACTION_ARGUMENT_PROGRESS_VALUE` | `value` |
| `ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE` | `text` |
| `ACTION_ARGUMENT_SELECTION_START_INT`, `ACTION_ARGUMENT_SELECTION_END_INT` | `start`, `end` |
| `ACTION_ARGUMENT_ROW_INT`, `ACTION_ARGUMENT_COLUMN_INT` | `row`, `column` |
| `ACTION_ARGUMENT_MOVE_WINDOW_X`, `ACTION_ARGUMENT_MOVE_WINDOW_Y` (pixels) | `x`, `y` (`px`) |
| `ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT`, `ACTION_ARGUMENT_EXTEND_SELECTION_BOOLEAN` | `granularity`, `extendSelection` |
| `ACTION_ARGUMENT_HTML_ELEMENT_STRING` | `element` |
| `ACTION_ARGUMENT_DIRECTION_INT` (`View.FOCUS_DOWN` and so on) | `direction` (`'down'` and so on) |
| `ACTION_ARGUMENT_PRESS_AND_HOLD_DURATION_MILLIS_INT` | `duration` |
| `ACTION_ARGUMENT_SCROLL_AMOUNT_FLOAT` | `amount` |

The arguments of `ACTION_SET_EXTENDED_SELECTION` are positions in the text of other views; they are not in this table, and the action is not among the action names.

## See also

- [`action`](action.md): which action it is
- [`performAccessibilityAction()`](../view.md#instance-methods): do an action with arguments
- [`AccessibilityActionEvent`](../accessibility-action-event.md)
