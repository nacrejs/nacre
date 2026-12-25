---
type: reference
web: WebSocket.close()
---

# `WebSocket`：`close()` 方法

**`close()`** 方法关闭连接。它立刻返回，关闭完成后派发 [`close`](close-event.md) 事件。

## 语法

```
close()
close(code)
close(code, reason)
```

### 参数

**`code`**

可选。关闭码，整数，按 `Number(v)` 转换后向零取整。不传或传 `null` 时用 `1000`（正常关闭）。常用的码见 [`close` 事件](close-event.md#关闭码)。

**`reason`**

可选。给服务器的说明，字符串。不传时不带说明。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

`code` 转不成有限数：`code: expected a finite number, got …`。

**`Error`，`name` 是 `'IllegalArgumentException'`**

这些情况下连接不关闭，[`readyState`](readystate.md) 不变：

- `code` 小于 `1000` 或者不小于 `5000`：`message` 以 `Code must be in range [1000,5000):` 开头。
- `code` 是协议保留、不能由 App 发出的码，比如 `1005`、`1006`：`message` 是 `Code 1005 is reserved and may not be used.` 这种形式。
- `reason` 按 UTF-8 编码超过 123 个字节：`message` 以 `reason.size() > 123:` 开头。

## 说明

- 调用后 [`readyState`](readystate.md) 立刻变成 `2`。关闭完成后派发 `close`，`readyState` 变成 `3`，事件的 `code` 是这里给的码，`wasClean` 是 `true`。
- 连接正在关闭或已经结束时再调，什么也不做，不报错。
- 连接还在连接中时调用，`readyState` 变成 `2`。之后不再派发 `open`，即使这时握手其实已经完成；可能先派发一次 `error`，最后派发一次 `close`，`readyState` 变成 `3`。

## 示例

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

**结果**：连上后输出 `true`；关闭完成后输出 `1000`。

## 和 Web 的差别

- 浏览器只接受 `1000` 或 `3000` 到 `4999` 的 `code`，否则抛 `InvalidAccessError`。这里接受 `1000` 到 `4999` 之间协议没有保留的码，别的码抛 `IllegalArgumentException`。
- 浏览器在 `reason` 超过 123 个字节时抛 `SyntaxError`。这里抛 `IllegalArgumentException`。

## 参见

- [`close` 事件](close-event.md)
