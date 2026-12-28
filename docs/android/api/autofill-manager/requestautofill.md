---
type: reference
native: "android.view.autofill.AutofillManager#requestAutofill"
---

# `AutofillManager`：`requestAutofill()` 方法

**`requestAutofill()`** 方法立刻请自动填充服务给一个视图出候选，和用户自己要求填写一样。

## 语法

```
requestAutofill(view)
```

### 参数

**`view`**

要填写的视图，通常是一个输入框。必须放在这个页面上：`view.activity` 是这个 `AutofillManager` 所属的页面。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 没有参数：`Failed to execute 'requestAutofill' on 'AutofillManager': 1 argument required, but only 0 present.`
- `view` 不是视图：`Failed to execute 'requestAutofill' on 'AutofillManager': parameter 1 is not of type 'View'.`

**`DOMException`**

- 页面已经销毁，`InvalidStateError`：`Failed to execute 'requestAutofill' on 'AutofillManager': the activity has been destroyed`
- `view` 是自由的，或者在别的页面上，`InvalidStateError`：`Failed to execute 'requestAutofill' on 'AutofillManager': the view is not attached to this activity`

参数先检查：`view` 不是视图时抛的是上面的 `TypeError`。

## 说明

- 用户点进服务要看的输入框时，系统自己开始填写，一般不用调它。它给用户主动要求填写的地方用：输入框旁边的「从密码管理器填写」按钮，或者菜单里的「自动填充」。
- 调了之后，系统开始一次新的填写，服务给出候选。
- 自动填充没开（[`isEnabled`](isenabled.md) 是 `false`）时调，不报错，没有效果。先读 `isEnabled`，开着才显示这类按钮。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';

  const password = new EditText(activity);
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];

  const fill = new TextView(activity);
  fill.text = '从密码管理器填写';
  fill.addEventListener('click', () => {
    if (activity.autofillManager.isEnabled) activity.autofillManager.requestAutofill(password);
  });

  page.addView(password);
  page.addView(fill);
  activity.setContentView(page);
});
```

**效果**：自动填充开着时，点「从密码管理器填写」，服务给出存过的密码。

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  try {
    e.activity.autofillManager.requestAutofill(field);
  } catch (err) {
    console.log(err instanceof DOMException ? err.name : err);
  }
});
```

**结果**：控制台输出 `InvalidStateError`：`field` 还没放进页面。

## 对应的 Android API

`AutofillManager.requestAutofill(View)`。Java 收任何视图；这里的视图要放在这个页面上，否则抛 `InvalidStateError`。

## 参见

- [`isEnabled`](isenabled.md)：自动填充开没开
- [`autofillHints`](../view.md)：告诉服务这个视图里该填什么
