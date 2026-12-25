---
type: reference
native: "android.content.Intent#getData"
---

# `OpenURLEvent`：`url` 属性

**`url`** 只读属性是打开本 App 的那条链接的完整地址，原样，比如 `'myapp://orders/42?ref=mail'`。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 是系统给的地址原样，运行时不解析、不改写。要拆开用 [`new URL(e.url)`](../url.md)。
- 协议是项目 `nacre.config.json` 的 `urlSchemes` 里声明的某一个，见[配置 App](../../guides/project-config.md)。
- 地址是外部输入。任何 App 都可以拼出一条用本 App 协议的地址来打开本 App，里面的内容不能直接相信，见指南[处理打开 App 的链接](../../guides/open-links.md)。

## 示例

```js
application.addEventListener('openurl', (e) => {
  const url = new URL(e.url);
  console.log(url.hostname, url.pathname, url.searchParams.get('ref'));
});
```

**效果**：App 被 `myapp://orders/42?ref=mail` 打开时，控制台输出 `orders /42 mail`。

## 对应的 Android API

`Intent.getData()` 的字符串形式（`intent.getData().toString()`）。JS 拿到的是字符串，不是 `Uri` 对象。

## 参见

- [`OpenURLEvent`](../open-url-event.md)
- [`URL`](../url.md)
- [处理打开 App 的链接](../../guides/open-links.md)
