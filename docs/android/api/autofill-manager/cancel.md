---
type: reference
native: "android.view.autofill.AutofillManager#cancel"
---

# `AutofillManager`：`cancel()` 方法

**`cancel()`** 方法结束这个页面上的这次填写，不保存：自动填充服务不再提示保存这次填的内容。

## 语法

```
cancel()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'cancel' on 'AutofillManager': the activity has been destroyed`。

## 说明

- 用户放弃一个表单时调：关掉登录界面、不登录了，或者从表单退回上一个界面。页面里的各个界面由 JS 用视图拼成，退回去时页面不结束，系统不知道这个表单已经不用了。
- 调了之后，服务不提示保存这次填的内容。
- 还没开始填写时调，不报错。
- 自动填充没开（[`isEnabled`](isenabled.md) 是 `false`）时调，不报错，没有效果。
- 表单提交成功时调 [`commit()`](commit.md)，不调它。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const form = new LinearLayout(activity);
  form.orientation = 'vertical';

  const password = new EditText(activity);
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];

  const close = new TextView(activity);
  close.text = '以后再说';
  close.addEventListener('click', () => {
    activity.autofillManager.cancel();
    activity.setContentView(new View(activity));
  });

  form.addView(password);
  form.addView(close);
  activity.setContentView(form);
});
```

**效果**：用户在密码框里输入一些内容后点「以后再说」，表单从页面上拿掉，服务不提示保存这个密码。

## 对应的 Android API

`AutofillManager.cancel()`。

## 参见

- [`commit()`](commit.md)：结束这次填写，算作完成
- [`AutofillManager`](../autofill-manager.md#一次填写什么时候结束)：一次填写什么时候结束
