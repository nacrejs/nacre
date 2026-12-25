---
type: reference
native: "android.view.autofill.AutofillManager#hasEnabledAutofillServices"
---

# `AutofillManager`：`hasEnabledAutofillServices` 属性

**`hasEnabledAutofillServices`** 只读属性表示这个 App 自己是不是用户在系统设置里选的自动填充服务。

## 值

布尔值。

- 可读：是。页面在的时候，每次读都向系统问一次现在的状态。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：这个 App 自己带着一个自动填充服务（比如由[原生模块](../native-modules.md)带进来），而且用户选的就是它。
- `false`：用户选的不是这个 App 的服务，或者没选服务。
- 它不回答「用户有没有选自动填充服务」：别的 App 的服务开着时，这里也是 `false`。要知道自动填充对这个 App 开没开，看 [`isEnabled`](isenabled.md)。
- 没有变化事件：Android 不通知它变了。回到 App 时页面派发 [`resume`](../activity/resume-event.md)，在那里再读一次。
- 页面销毁之后读出销毁那一刻的值。
- 在 Pixel 6（Android 17）上读到的是布尔值。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const manager = e.activity.autofillManager;
  console.log(manager.hasEnabledAutofillServices, manager.isEnabled);
});
```

**结果**：用户选了别的 App 的自动填充服务时，控制台输出 `false true`。

## 对应的 Android API

`AutofillManager.hasEnabledAutofillServices()`。

## 参见

- [`isEnabled`](isenabled.md)：自动填充对这个 App 开没开
