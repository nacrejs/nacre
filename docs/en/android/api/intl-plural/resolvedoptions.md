---
type: reference
---

# `Intl.PluralRules`: `resolvedOptions()` method

The **`resolvedOptions()`** method returns a new object with properties reflecting the actual locale, pluralization type, digit options, and `pluralCategories` computed during initialization.

## Syntax

```
resolvedOptions()
```

### Parameters

None.

### Return value

A new plain object; mutating it doesn't affect the `Intl.PluralRules` instance. Properties include `locale`, `type`, `notation`, `minimumIntegerDigits`, either fraction or significant digit pairs, `pluralCategories`, `roundingIncrement`, `roundingMode`, `roundingPriority`, and `trailingZeroDisplay`.

### Exceptions

**`TypeError`**

Called on a value that isn't an `Intl.PluralRules`: `Intl.PluralRules.prototype.resolvedOptions called on a value that is not an Intl.PluralRules`.

## Examples

```js
const pr = new Intl.PluralRules('ar-EG');
const resolved = pr.resolvedOptions();
console.log(resolved.locale, resolved.type, JSON.stringify(resolved.pluralCategories));
```

**Result**: the console outputs `ar-EG cardinal ["zero","one","two","few","many","other"]`.

## See also

- [Constructor](constructor.md)
- [`Intl.PluralRules`](../intl-plural.md)
