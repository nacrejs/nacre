---
type: reference
native: "android.widget.TextView#setMarqueeRepeatLimit"
---

# `TextView`: `marqueeRepeatLimit` property

The **`marqueeRepeatLimit`** property is how many times the marquee scrolls. The marquee is what happens when [`ellipsize`](ellipsize.md) is `'marquee'`: a line of text that doesn't fit scrolls sideways inside the view.

## Value

An integer (0 or greater), or `Infinity`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `3`.
- `Infinity`: scrolls forever.
- A fraction is truncated toward zero: writing `'2.7'` reads back `2`. A number in a string is converted as usual, and `'Infinity'` gives `Infinity`.
- It has an effect only when `ellipsize` is `'marquee'`.

### Invalid values

- Neither a finite number nor `Infinity` (`'abc'`, `NaN`, `-Infinity`, `undefined`): throws `TypeError`, for example `marqueeRepeatLimit: expected a finite number, got NaN`.
- A negative number: throws `RangeError`, for example `marqueeRepeatLimit: expected a number not less than 0 or Infinity, got -1`. To scroll forever, write `Infinity`, not `-1`.
- After a throw the value doesn't change.

## Examples

```js
const ticker = new TextView();
ticker.text = 'Breaking: today\'s closing prices are in. Tap here to see the gains, losses, and volume of every market';
ticker.maxLines = 1;
ticker.ellipsize = 'marquee';
ticker.marqueeRepeatLimit = Infinity;
console.log(ticker.marqueeRepeatLimit);
```

**Result**: The console prints `Infinity`. Once the marquee starts, it keeps scrolling and never stops.

## Corresponding Android API

`TextView.setMarqueeRepeatLimit(int)` and `getMarqueeRepeatLimit()`. Java's `-1` (forever) is written `Infinity`.

## See also

- [`ellipsize`](ellipsize.md): write `'marquee'` to turn the marquee on
- [`maxLines`](maxlines.md): the maximum number of lines to display
