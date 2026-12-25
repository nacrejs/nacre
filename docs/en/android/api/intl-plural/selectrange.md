---
type: reference
---

# `Intl.PluralRules`: `selectRange()` method

The **`selectRange()`** method selects a plural category for a numeric range in the standard. Calling it here throws `TypeError`.

## Syntax

```
selectRange(start, end)
```

### Parameters

The standard range bounds. Not evaluated here; calling it throws directly.

### Return value

None. Always throws.

### Exceptions

**`TypeError`**

- Called on an `Intl.PluralRules`: `Intl.PluralRules.prototype.selectRange is not supported by this runtime`.
- Called on a non-`Intl.PluralRules` receiver: `Intl.PluralRules.prototype.selectRange called on a value that is not an Intl.PluralRules`.

## Examples

```js
try {
  new Intl.PluralRules('en-US').selectRange(1, 5);
} catch (err) {
  console.log(String(err));
}
```

**Result**: outputs `TypeError: Intl.PluralRules.prototype.selectRange is not supported by this runtime`.

## See also

- [`select()`](select.md)
