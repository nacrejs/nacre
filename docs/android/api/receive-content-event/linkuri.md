---
type: reference
native: "android.view.ContentInfo#getLinkUri"
---

# `ReceiveContentEvent`：`linkUri` 属性

**`linkUri`** 只读属性是内容附带的一个网页地址：内容在网上的出处。比如键盘里搜 GIF 发出来时，键盘可以附上这张 GIF 所在网页的地址。

## 值

字符串或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 有附带的地址时是这个地址，一般是 `https://…`。键盘发来的内容带不带、带什么地址，由键盘决定。
- 没有附带地址时是 `null`。
- 内容本身不在这个地址上：要读内容，读 [`clip`](clip.md) 里项的 `uri`。`linkUri` 只用来显示或者记下出处。
- [`performReceiveContent()`](../view.md#实例方法) 派发的：是传进去的 `linkUri`，没传是 `null`。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['image/*'];
    field.addEventListener('receivecontent', (ev) => {
      if (ev.linkUri !== null) console.log('出处：' + ev.linkUri);
    });
  }
  e.activity.setContentView(field);
});
```

**效果**：放进页面后，键盘发来一张附带网页地址的 GIF，控制台输出 `出处：` 加上这个地址。

## 对应的 Android API

`ContentInfo.getLinkUri()`。Java 得到 `Uri` 对象，这里是字符串。

## 参见

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`clip`](clip.md)：内容本身
