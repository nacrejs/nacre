---
type: reference
native: UINavigationItem.subtitle
---

# `UINavigationItem`: `subtitle` property

The **`subtitle`** property is a line of small text below the navigation bar's title (iOS 26 and later).

## Value

`string | null | undefined`. A string or `null` on iOS 26 and later; below iOS 26, reading returns `undefined` (and writing has no native effect).

- Readable and writable.
- The default is `null`: no subtitle.
- Values that are not strings are converted with `String()`; writing `null` or `undefined` gives `null`.
- Verified on iOS 26 and later; how it looks on screen is **not verified in the simulator**.
- No event fires when it changes: only code changes it.

## Examples

```js
const page = new UIViewController();
page.title = 'Inbox';
page.navigationItem.subtitle = '12 items';
console.log(page.navigationItem.subtitle);
```

**Result**: The console prints `12 items`. While the view controller is at the top of the navigation stack, a line of small text "12 items" appears below the title; **how it looks is not verified in the simulator**. Write `null` to remove it.

## Corresponding iOS API

`UINavigationItem.subtitle` (iOS 26 and later).

## See also

- [`title`](title.md)
