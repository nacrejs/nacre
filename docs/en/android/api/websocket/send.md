---
type: reference
web: WebSocket.send()
---

# `WebSocket`: `send()` method

The **`send()`** method puts a message in the connection's send queue, and the connection sends the queued messages in order. A string is sent as a text message; the other types are sent as binary messages.

## Syntax

```
send(data)
```

### Parameters

**`data`**

The content to send:

| Type | Sent as |
| --- | --- |
| String | A text message |
| [`Blob`](../blob.md), `ArrayBuffer`, typed array (such as `Uint8Array`) | A binary message |

### Return value

A Promise. Fulfills with `true` when the message is put in the send queue. It waits neither for the message to go out over the network nor for the server to acknowledge it: fulfillment does not mean the server has received it.

When the Promise is rejected, the rejection reason is one of these:

| Rejection reason | `message` | When |
| --- | --- | --- |
| A [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'` | `send: the socket is not open` | The connection is not open: it is still connecting, closing, or has ended |
| `TypeError` | `send: expects a string or a Blob` | `data` is not one of the types in the table above |
| A [`DOMException`](../dom-exception.md) whose `name` is `'NetworkError'` | `send: the socket is closing or its send queue is full` | The message can't be put in the send queue: the connection is closing, or the send queue is full. There is no `cause` |

### Exceptions

Does not throw directly. All errors are reported by rejecting the returned Promise.

## Description

A message sent with `send()` before the connection is open is not held and sent after connecting. Put content that should be sent as soon as the connection opens in the [`open`](open-event.md) callback.

## Examples

### Sending text and binary

```js
const ws = new WebSocket('wss://echo.websocket.org');
ws.addEventListener('open', () => {
  ws.send('text').then(() => console.log('Sent'));
  ws.send(new Uint8Array([1, 2, 3, 4, 5]));
});
```

**Result**: once connected, a text message is sent first, and `Sent` is logged when it is put in the send queue; then a 5-byte binary message is sent.

### Sending before connecting

```js
const early = new WebSocket('wss://echo.websocket.org');
early.send('too early').catch((err) => {
  console.log(err.name, err.message);
});
```

**Result**: logs `InvalidStateError send: the socket is not open`.

## Differences from the web

- The browser's `send()` has no return value; here it returns a Promise that fulfills when the message is in the send queue.
- In browsers, calling `send()` before the connection is open throws immediately; here the returned Promise is rejected.

## See also

- [`message` event](message-event.md): receiving messages
- [`Blob`](../blob.md)
