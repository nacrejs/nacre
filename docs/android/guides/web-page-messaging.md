# 让网页和 App 互发消息

这一篇讲怎么通过原生 [`WebView.createWebMessageChannel()`](../api/web-view.md#实例方法)、[`WebMessage`](../api/web-message.md) 和 [`WebMessagePort`](../api/web-message-port.md) 在 App 与网页之间建立双向消息通道。

如果只是从 App 侧一次性读页面数据或触发页面函数，直接用 [`evaluateJavascript()`](../api/web-view.md#实例方法)，见[显示网页](web-pages.md#在网页里执行-javascript)。

## 推荐的做法

- **指定明确的 `targetOrigin`，不要随意传通配符。** `postWebMessage(message, targetOrigin)` 只把消息投递给匹配该 origin 的文档。
- **在 `port1` 监听里校验网页发来的载荷格式。** 把 `event.data` 当作不可信输入做解析和类型校验。
- **页面跳转或销毁时关闭并重建端口。** 调用 `port.close()` 及时释放端口。

## 建立双向消息通道

App 先创建一对端口 `[port1, port2]`，页面加载完成后把 `port2` 连同初始消息投递给网页；App 留在手上的 `port1` 监听 `message` 事件并用 `postMessage()` 回传数据：

```js
web.addEventListener('pagefinished', () => {
  const [port1, port2] = web.createWebMessageChannel();

  port1.addEventListener('message', (event) => {
    console.log('收到网页消息:', event.data);
    if (event.data === 'ping') {
      port1.postMessage(new WebMessage('pong'));
    }
  });

  web.postWebMessage(new WebMessage('init', [port2]), 'https://my.app');
});
```

网页里接收转移过来的端口并建立通信：

```html
<script>
  window.addEventListener('message', (ev) => {
    const port = ev.ports && ev.ports[0];
    if (!port) return;
    port.onmessage = (m) => {
      console.log('收到 App 回复:', m.data);
    };
    port.postMessage('ping');
  });
</script>
```
