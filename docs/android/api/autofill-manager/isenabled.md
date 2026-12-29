---
type: reference
native: "android.view.autofill.AutofillManager#isEnabled"
---

# `AutofillManager`：`isEnabled` 属性

**`isEnabled`** 只读属性表示自动填充对这个 App 开没开：用户在系统设置里选了自动填充服务，服务也没有把这个 App 排除在外。

## 值

布尔值。

- 可读：是。页面在的时候，每次读都向系统问一次现在的状态。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：开着。用户点进服务要看的输入框时，系统开始一次填写；[`requestAutofill()`](requestautofill.md) 能请服务给出候选。
- `false`：没开：用户没选服务，或者服务把这个 App 排除了，或者手机不支持自动填充。[`commit()`](commit.md)、[`cancel()`](cancel.md)、[`requestAutofill()`](requestautofill.md) 不报错，没有效果。
- 没有变化事件：Android 不通知它变了。用户可能在系统设置里改，回到 App 时页面派发 [`resume`](../activity.md)，在那里再读一次。
- 页面销毁之后读出销毁那一刻的值。
- 要不要给用户显示「从密码管理器填写」这类按钮，看它。
- 在 Pixel 6（Android 17）上读到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('resume', () => {
    console.log('自动填充开着', activity.autofillManager.isEnabled);
  });
});
```

**效果**：页面每次到前台，控制台输出一次 `自动填充开着 true` 或 `自动填充开着 false`。

## 对应的 Android API

`AutofillManager.isEnabled()`。

## 参见

- [`isAutofillSupported`](isautofillsupported.md)：手机支不支持
- [`requestAutofill()`](requestautofill.md)：请服务给出候选
- [`resume`](../activity.md)：回到前台时再读一次
