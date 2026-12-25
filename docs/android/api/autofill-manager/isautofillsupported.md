---
type: reference
native: "android.view.autofill.AutofillManager#isAutofillSupported"
---

# `AutofillManager`：`isAutofillSupported` 属性

**`isAutofillSupported`** 只读属性表示这台手机支不支持自动填充。

## 值

布尔值。

- 可读：是。页面在的时候，每次读都向系统问一次现在的状态。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：支持。用户可以在系统设置里选自动填充服务。支持不等于开着：用户可能没选服务，开没开看 [`isEnabled`](isenabled.md)。
- `false`：不支持，比如一些低配置的手机，或者设备的管理策略禁止使用自动填充。这时 [`isEnabled`](isenabled.md)、[`hasEnabledAutofillServices`](hasenabledautofillservices.md) 也是 `false`，[`commit()`](commit.md)、[`cancel()`](cancel.md)、[`requestAutofill()`](requestautofill.md) 什么都不做。
- 没有变化事件：Android 不通知它变了。回到 App 时页面派发 [`resume`](../activity/resume-event.md)，在那里再读一次。
- 页面销毁之后读出销毁那一刻的值。
- 在 Pixel 6（Android 17）上读到的是布尔值。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log('支持自动填充', e.activity.autofillManager.isAutofillSupported);
});
```

**效果**：页面建好时，控制台输出 `支持自动填充 true` 或 `支持自动填充 false`。

## 对应的 Android API

`AutofillManager.isAutofillSupported()`。

## 参见

- [`isEnabled`](isenabled.md)：自动填充对这个 App 开没开
