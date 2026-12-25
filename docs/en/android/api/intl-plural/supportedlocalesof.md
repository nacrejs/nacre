---
type: reference
---

# `Intl.PluralRules.supportedLocalesOf()` static method

The **`Intl.PluralRules.supportedLocalesOf()`** static method picks out the given locales for which the system has data.

## Syntax

```
Intl.PluralRules.supportedLocalesOf(locales)
Intl.PluralRules.supportedLocalesOf(locales, options)
```

### Parameters

**`locales`**

A locale tag or array of locale tags. Follows the same rules as the [constructor](constructor.md).

**`options`**

Optional; contains `localeMatcher` (`'best fit'` or `'lookup'`).

### Return value

An array of canonicalized locale tag strings supported by the system. Unsupported locales are omitted.

### Exceptions

Same as the [constructor](constructor.md#exceptions) rules for `locales` and `localeMatcher`.

## Examples

```js
console.log(JSON.stringify(Intl.PluralRules.supportedLocalesOf(['zh-CN', 'xx', 'en-us'])));
```

**Result**: the console outputs `["zh-CN","en-US"]`.

## See also

- [`Intl.PluralRules`](../intl-plural.md)
- [`Intl.NumberFormat.supportedLocalesOf()`](../intl/supportedlocalesof.md)
