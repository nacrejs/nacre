---
type: reference
native: UIButton.currentTitleColor
---

# `UIButton`: `currentTitleColor` property

The **`currentTitleColor`** property is the title color the button is displaying right now: the one selected by the current [state](../ui-button.md#states).

## Value

A [`UIColor`](../ui-color.md) object.

- Read-only. Assigning to it throws `TypeError`.
- When the current state hasn't been set separately, it reads the one for the `normal` state.
- There is no change notification. It changes with the button's [state](../ui-button.md#states): when a finger touches down and lifts (the system fires [control events](../ui-control.md#events) such as `touchdown` and `touchupinside`), or when code changes `isEnabled` or `isSelected`. The state itself has no change event, so read it again at those moments.
- Always has a value; never `null`.

## Examples

```js
const button = UIButton.buttonWithType('system');
button.setTitleColor(UIColor.systemRedColor, { forState: ['normal'] });
console.log(button.currentTitleColor === UIColor.systemRedColor);
```

**Result**: Prints `true`.

## Corresponding iOS API

`UIButton.currentTitleColor`.

## See also

- [States](../ui-button.md#states): when the button is in which state
