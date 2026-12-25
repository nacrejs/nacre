---
type: reference
---

# `WebSocket`：`maximumMessageSize` 属性

**`maximumMessageSize`** 属性是这条连接能接收的单条消息的最大长度。

## 值

数，单位是字节。

- 可读，可写。
- 默认值是 `1048576`（1 MB）。
- 文本消息按 UTF-8 编码后的字节数算。
- 收到的消息超过这个长度时，这条消息不派发 [`message`](message-event.md)，连接断开：先派发 [`error`](error-event.md)，`message` 是 `message of … bytes exceeds maximumMessageSize (…)`，再派发 [`close`](close-event.md)，`code` 是 `1006`。
- 只有 App 自己会改它，所以没有变化的事件。

### 写错时

写入的值按 `Number(v)` 转换后向零取整。转换结果不是有限数时抛 `TypeError`：`maximumMessageSize: expected a finite number, got …`。

## 示例

```js
const ws = new WebSocket('wss://echo.websocket.org');
ws.maximumMessageSize = 4096;
console.log(ws.maximumMessageSize);
```

**结果**：控制台输出 `4096`。

## 和 Web 的差别

Web 没有这个属性。

## 参见

- [`message` 事件](message-event.md)
