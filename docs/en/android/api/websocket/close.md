---
type: reference
web: WebSocket.close()
---

# `WebSocket`: `close()` method

The **`close()`** method closes the connection. It returns immediately, and the [`close`](close-event.md) event fires when closing completes.

## Syntax

```
close()
close(code)
close(code, reason)
```

### Parameters

**`code`**

Optional. The close code, an integer: converted with `Number(v)` and truncated toward zero. When omitted or `null`, `1000` (normal closure) is used. For common codes, see the [`close` event](close-event.md#close-codes).

**`reason`**

Optional. An explanation for the server, a string. When omitted, no explanation is sent.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

`code` does not convert to a finite number: `code: expected a finite number, got …`.

**An `Error` whose `name` is `'IllegalArgumentException'`**

In these cases the connection isn't closed and [`readyState`](readystate.md) doesn't change:

- `code` is less than `1000` or not less than `5000`: `message` starts with `Code must be in range [1000,5000):`.
- `code` is reserved by the protocol and can't be sent by the app, such as `1005` or `1006`: `message` has the form `Code 1005 is reserved and may not be used.`
- `reason` is longer than 123 bytes when encoded as UTF-8: `message` starts with `reason.size() > 123:`.

## Description

- After the call, [`readyState`](readystate.md) becomes `2` immediately. When closing completes, `close` fires and `readyState` becomes `3`; the event's `code` is the code given here, and `wasClean` is `true`.
- Calling it again while the connection is closing or has ended does nothing and does not throw.
- When called while the connection is still connecting, `readyState` becomes `2`. After that, `open` never fires, even if the handshake had in fact already finished; an `error` may fire first, and then `close` fires once and `readyState` becomes `3`.

## Examples

```js
const ws = new WebSocket('wss://echo.websocket.org');
ws.addEventListener('open', () => {
  ws.close(1000, 'bye');
  console.log(ws.readyState === WebSocket.CLOSING);
});
ws.addEventListener('close', (e) => {
  console.log(e.code);
});
```

**Result**: once connected, logs `true`; when closing completes, logs `1000`.

## Differences from the web

- Browsers accept only `1000` or `3000` to `4999` as `code`; anything else throws `InvalidAccessError`. Here codes from `1000` to `4999` that the protocol doesn't reserve are accepted, and other codes throw `IllegalArgumentException`.
- Browsers throw `SyntaxError` when `reason` is longer than 123 bytes. Here it throws `IllegalArgumentException`.

## See also

- [`close` event](close-event.md)
