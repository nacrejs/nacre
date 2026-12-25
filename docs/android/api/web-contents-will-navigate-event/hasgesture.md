---
type: reference
native: "android.webkit.WebResourceRequest#hasGesture"
---

# `WebContentsWillNavigateEvent`：`hasGesture` 属性

**`hasGesture`** 属性说明这次跳转是不是用户点了一下引起的。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- 网页的脚本自己改 `location` 引起的跳转，它是 `false`。
- 用户点链接引起的跳转，它是 `true`。
- 用 [`new`](constructor.md) 创建时没给，是 `false`。

## 示例

```js
/** @param {WebContents} contents */
function blockScriptedRedirects(contents) {
  contents.addEventListener('will-navigate', (e) => {
    if (!e.hasGesture) {
      e.preventDefault();
      console.log('网页自己要跳到', e.url);
    }
  });
}
```

**效果**：网页的脚本自己发起的跳转被拦下，控制台输出要去的地址；用户点链接照常跳转。

## 对应的 Android API

`WebResourceRequest.hasGesture()`。

## 参见

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
