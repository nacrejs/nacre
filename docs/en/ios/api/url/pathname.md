---
type: reference
web: URL.pathname
---

# `URL`: `pathname` property

The **`pathname`** property is the path of the address.

## Value

A string.

- Readable and writable.
- At least `/`: an address without a path reads back `/`.
- In the path read back, `.` and `..` have been resolved, spaces are encoded as `%20`, and parts that were already encoded are kept as-is; non-ASCII characters such as Chinese are percent-encoded as UTF-8 (for example, `/路径/子项` reads back as `/%E8%B7%AF%E5%BE%84/%E5%AD%90%E9%A1%B9`; verified in the simulator and on a device).
- When writing, the leading `/` can be omitted; it is added automatically.
- Example: the `pathname` of `https://u:p@a.com:8080/p/q?x=1#f` is `/p/q`.

### Invalid values

After assignment the whole address is parsed again. When the new value makes the address invalid, the assignment has no effect, the address stays as it was, and nothing is thrown.

## Examples

```js
const w = new URL('https://a.com/p');
w.pathname = 'q';
console.log(w.href);
```

**Result**: Logs `https://a.com/q`.

## Differences from the web

Same as the web.

## See also

- [Addresses are normalized](../url.md#addresses-are-normalized)
