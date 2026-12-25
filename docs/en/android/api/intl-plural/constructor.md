---
type: reference
---

# `Intl.PluralRules()` constructor

The **`Intl.PluralRules()`** constructor creates a plural-rules object for the given locale and options.

## Syntax

```
new Intl.PluralRules()
new Intl.PluralRules(locales)
new Intl.PluralRules(locales, options)
```

### Parameters

**`locales`**

Optional. A locale tag string or array of locale tags; uses the system's preferred language when omitted or `undefined`.

**`options`**

Optional configuration object:

- **`localeMatcher`**: `'best fit'` (default) or `'lookup'`.
- **`type`**: `'cardinal'` (default) or `'ordinal'`.
- **`notation`**: `'standard'` (default). Passing `'scientific'`, `'engineering'`, or `'compact'` throws `RangeError`.
- **`minimumIntegerDigits`**: `1` to `21`; defaults to `1`.
- **`minimumFractionDigits`**: `0` to `100`; defaults to `0` when significant digits aren't set.
- **`maximumFractionDigits`**: `0` to `100`; defaults to `Math.max(minimumFractionDigits, 3)` when significant digits aren't set.
- **`minimumSignificantDigits`**, **`maximumSignificantDigits`**: `1` to `21`.

### Return value

A new `Intl.PluralRules`.

### Exceptions

**`TypeError`**

- Called without `new`: `Constructor Intl.PluralRules requires 'new'`.
- Passing `null` as `options`: `options must be an object, got null`.

**`RangeError`**

- Invalid locale tags or out-of-range option values.
- Using an unsupported option such as non-`'standard'` `notation`, `roundingIncrement` other than `1`, `roundingMode` other than `'halfExpand'`, or `roundingPriority` / `trailingZeroDisplay` other than `'auto'`.

## Examples

```js
const pr = new Intl.PluralRules('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
console.log(pr.select(1), pr.select(2));
```

**Result**: the console outputs `other other` (because formatting `1` with at least 1 fraction digit produces `1.0`, which selects `'other'` in English cardinal rules).

## See also

- [`Intl.PluralRules`](../intl-plural.md)
- [`resolvedOptions()`](resolvedoptions.md)
