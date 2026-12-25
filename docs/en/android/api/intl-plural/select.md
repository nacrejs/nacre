---
type: reference
---

# `Intl.PluralRules`: `select()` method

The **`select()`** method returns a string indicating which plural rule to use for locale-aware formatting based on this object's locale and digit options.

## Syntax

```
select(number)
```

### Parameters

**`number`**

A number, or a value converted with `Number(value)`. `NaN`, `Infinity`, and `-Infinity` return `'other'`.

### Return value

One of `'zero'`, `'one'`, `'two'`, `'few'`, `'many'`, or `'other'`.

### Exceptions

**`TypeError`**

Called on a value that isn't an `Intl.PluralRules`: `Intl.PluralRules.prototype.select called on a value that is not an Intl.PluralRules`.

## Examples

```js
const pr = new Intl.PluralRules('ru-RU');
console.log(pr.select(1), pr.select(2), pr.select(5));
```

**Result**: the console outputs `one few many`.

## See also

- [`selectRange()`](selectrange.md)
- [`resolvedOptions()`](resolvedoptions.md)
