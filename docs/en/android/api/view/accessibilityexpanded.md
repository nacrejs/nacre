---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setExpandedState"
---

# `View`: `accessibilityExpanded` property

The **`accessibilityExpanded`** property tells the screen reader (TalkBack) whether this view is expanded or collapsed: a folded explanation, a drop-down menu, a bottom sheet that can be pulled up. Android 16 and later only.

## Value

`true`, `false`, `'partial'` or `null`:

| Value | Meaning |
| --- | --- |
| `true` | Fully expanded |
| `'partial'` | Partly expanded: for example, a bottom sheet pulled halfway up |
| `false` | Collapsed |
| `null` | Not something that expands; the screen reader doesn't say an expanded state |

- Readable: yes. What you read back is always the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. If it is changed while the view is in an activity, the screen reader is told right away.
- Default: `null`.
- **Before Android 16 there is no such property**: `'accessibilityExpanded' in view` is `false`, reading it gives `undefined`, and writing it has no effect. Code that depends on the version checks for the property first.
- It only changes the state the screen reader says, not how the view looks, and it adds no action: the screen reader's "expand" and "collapse" actions go in [`accessibilityActions`](accessibilityactions.md) (`'expand'`, `'collapse'`), and you expand and collapse it yourself in [`accessibilityaction`](accessibilityaction-event.md).

### Invalid values

It doesn't throw.

- A value that isn't a string is converted by truthiness: `1` gives `true`, `0` gives `false`. Writing `undefined` is the same as writing `null`.
- For a string other than `'partial'`, the console prints a warning, and the value doesn't change:

  ```
  [Nacre] accessibilityExpanded: expected true, false, "partial" or null, got "full", ignored
  ```

## Examples

```js
const faq = new LinearLayout();
const answer = new TextView();
answer.text = 'Refunds go back to the original payment method within 3 business days.';
answer.visibility = 'gone';
faq.addView(answer);
if ('accessibilityExpanded' in faq) faq.accessibilityExpanded = false;
faq.accessibilityActions = [{ action: 'expand' }];
faq.addEventListener('accessibilityaction', (e) => {
  if (e.action !== 'expand' && e.action !== 'collapse') return;
  const open = e.action === 'expand';
  answer.visibility = open ? 'visible' : 'gone';
  if ('accessibilityExpanded' in faq) faq.accessibilityExpanded = open;
  faq.accessibilityActions = [{ action: open ? 'collapse' : 'expand' }];
  e.preventDefault();
});
```

**Effect**: When the screen reader stops on this block it says "collapsed"; after the user chooses "expand", the explanation appears, the screen reader says "expanded", and the actions menu offers "collapse" instead. On systems before Android 16, only the expanded state isn't said.

## Corresponding Android API

Java's `View` has no method for setting the expanded state: you have to install a `View.AccessibilityDelegate` and call `AccessibilityNodeInfo.setExpandedState(…)` (Android 16 and later) in `onInitializeAccessibilityNodeInfo()`.

| Java | JS |
| --- | --- |
| `EXPANDED_STATE_FULL` | `true` |
| `EXPANDED_STATE_PARTIAL` | `'partial'` |
| `EXPANDED_STATE_COLLAPSED` | `false` |
| `EXPANDED_STATE_UNDEFINED` | `null` |

## See also

- [`accessibilityActions`](accessibilityactions.md): the `'expand'` and `'collapse'` actions
- [`accessibilityChecked`](accessibilitychecked.md): the checked state
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#expanded-and-collapsed)
