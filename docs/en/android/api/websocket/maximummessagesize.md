---
type: reference
---

# `WebSocket`: `maximumMessageSize` property

The **`maximumMessageSize`** property is the maximum size of a single message this connection can receive.

## Value

A number, in bytes.

- Readable and writable.
- The default is `1048576` (1 MB).
- A text message is measured in bytes after UTF-8 encoding.
- When a received message is larger than this, no [`message`](message-event.md) event fires for it, and the connection drops: [`error`](error-event.md) fires first, with `message` set to `message of … bytes exceeds maximumMessageSize (…)`, then [`close`](close-event.md) fires with `code` `1006`.
- Only the app itself changes it, so there is no change event.

### Invalid values

A written value is converted with `Number(v)` and truncated toward zero. If the result is not a finite number, it throws `TypeError`: `maximumMessageSize: expected a finite number, got …`.

## Examples

```js
const ws = new WebSocket('wss://echo.websocket.org');
ws.maximumMessageSize = 4096;
console.log(ws.maximumMessageSize);
```

**Result**: the console logs `4096`.

## Differences from the web

The web has no such property.

## See also

- [`message` event](message-event.md)
