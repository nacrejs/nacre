---
type: reference
web: URL.hostname
---

# `URL`: `hostname` property

The **`hostname`** property is the host of the address, without the port.

## Value

A string.

- Readable and writable.
- Read back in lowercase.
- A non-ASCII domain is converted to the form starting with `xn--`: the `hostname` of `https://例え.jp` is `xn--r8jz45g.jp`.
- Writing it leaves the port unchanged.
- Example: the `hostname` of `https://u:p@a.com:8080/p/q?x=1#f` is `a.com`.

### Invalid values

After assignment the whole address is parsed again. When the new value makes the address invalid, the assignment has no effect, the address stays as it was, and nothing is thrown.

## Examples

```js
const u = new URL('https://a.com:8080/x');
u.hostname = 'b.com';
console.log(u.host);
```

**Result**: Logs `b.com:8080`.

## Differences from the web

Same as the web.

## See also

- [`host`](host.md): host plus port
