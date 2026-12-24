---
type: reference
native: "-[UIView setNeedsDisplay]"
---

# `UIView`: `setNeedsDisplay()` method

The **`setNeedsDisplay()`** method marks this view as needing to be redrawn.

## Syntax

```
setNeedsDisplay()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None.

## Examples

```js
const view = new UIView();
view.setNeedsDisplay();
```

**Effect**: Marks the view for redraw (verified to run without throwing in simulator acceptance; UIKit schedules redraw on the next pass).

## Corresponding iOS API

`-[UIView setNeedsDisplay]`.

## See also

- [`setNeedsDisplayInRect()`](setneedsdisplayinrect.md): redraw only part of it
