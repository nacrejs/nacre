---
type: reference
native: "android.view.View#setAccessibilityTraversalAfter"
---

# `View`: `accessibilityTraversalAfter` property

The **`accessibilityTraversalAfter`** property adjusts the screen reader's (TalkBack's) **reading order**: the screen reader reads the view it points to first, then this view.

By default the screen reader orders views by their position on the screen. Where ordering by position gets it wrong, such as a two-column layout or views stacked on top of each other, use this and [`accessibilityTraversalBefore`](accessibilitytraversalbefore.md) to change it.

## Value

A view, or `null`.

- Readable: yes. What you read back is the view object you wrote.
- Writable: yes. It can be written while the view is free, and the view pointed to can also be free.
- Default: `null`, the default order.
- It takes effect only when both views are in the same activity. When the view pointed to isn't in this activity, it doesn't report an error and has no effect.

### Invalid values

When it is neither a view nor `null`, it throws `TypeError` and the value doesn't change, for example `accessibilityTraversalAfter: expected a View or null, got 3`. `undefined` gives `null`.

## Examples

```js
const question = new TextView();
question.text = 'Turn on notifications?';
const answer = new TextView();
answer.text = 'On';
answer.accessibilityTraversalAfter = question;
console.log(answer.accessibilityTraversalAfter === question);
```

**Result**: The console prints `true`. After the two views are put in the same activity, the screen reader says "Turn on notifications?" first, then "On".

## Corresponding Android API

`View.setAccessibilityTraversalAfter(int)` and `getAccessibilityTraversalAfter()`. Java takes the id of another view; here it takes the view directly.

## See also

- [`accessibilityTraversalBefore`](accessibilitytraversalbefore.md): the opposite direction
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
