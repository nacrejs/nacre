---
type: reference
web: URLSearchParams.entries()
---

# `URLSearchParams`: `entries()` method

The **`entries()`** method returns an iterator that yields `[name, value]` for each parameter in list order.

## Syntax

```
entries()
```

### Parameters

None.

### Return value

An iterator; each item is an array of two strings, `[name, value]`.

### Exceptions

None.

## Description

Iterating a `URLSearchParams` directly with `for...of` is the same as iterating `entries()`. If the list is modified during iteration, it iterates over a snapshot taken when iteration began: for example, items added with `append()` during iteration do not appear in the current loop (verified in the simulator and on a device).

## Examples

```js
const q = new URLSearchParams('a=1&b=2');
for (const [name, value] of q) {
  console.log(name, value);
}
```

**Result**: logs `a 1` and `b 2`.

## Differences from the web

Same as the web.

## See also

- [`forEach()`](foreach.md)
