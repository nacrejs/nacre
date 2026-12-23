---
type: reference
native: UIWindowScene.closureConfirmation
---

# `UIWindowScene`：`closureConfirmation` 属性

**`closureConfirmation`** 属性对应 iOS 27.0 新增的窗口关闭确认属性。

## 值

`unknown`（iOS 27 起），在低于 iOS 27 的系统及当前运行时上读取返回 `undefined`。

- 只读。给它赋值抛 `TypeError`。
- 在 iOS 26 模拟器上实测读取返回 `undefined`。

## 示例

```js
application.addEventListener('sceneconnect', (e) => {
  console.log(e.scene.closureConfirmation);
});
```

**结果**：在 iOS 26 上输出 `undefined`。

## 对应的 iOS API

`UIWindowScene.closureConfirmation`（iOS 27.0 起）。
