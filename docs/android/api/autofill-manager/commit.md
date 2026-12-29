---
type: reference
native: "android.view.autofill.AutofillManager#commit"
---

# `AutofillManager`：`commit()` 方法

**`commit()`** 方法结束这个页面上的这次填写，算作完成：用户在表单里新填、改过的内容，自动填充服务这时可以提示保存。

## 语法

```
commit()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'commit' on 'AutofillManager': the activity has been destroyed`。

## 说明

- 表单提交成功之后调：登录、注册、改密码、填完收货地址。页面里的各个界面由 JS 用视图拼成，提交之后页面不结束，系统不知道这次填写已经完成，要 App 自己告诉它。
- 提交失败（比如密码错了）时不要调，否则服务会提示保存一个错的密码。用户改完再提交，成功后再调。
- 调了之后，服务提示用户保存。提示的样子由服务决定。
- 还没开始填写（用户没点进过服务要看的输入框）时调，不报错。
- 自动填充没开（[`isEnabled`](isenabled.md) 是 `false`）时调，不报错，没有效果。
- 调完之后，用户再点进一个输入框，系统开始新的一次填写。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const form = new LinearLayout(activity);
  form.orientation = 'vertical';

  const account = new EditText(activity);
  account.autofillHints = ['username'];
  const password = new EditText(activity);
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];
  password.imeOptions = EditorInfo.IME_ACTION_DONE;

  password.addEventListener('editoraction', async () => {
    const response = await fetch('https://example.com/login', {
      method: 'POST',
      body: JSON.stringify({ account: account.text, password: password.text }),
    });
    if (response.ok) activity.autofillManager.commit();
  });

  form.addView(account);
  form.addView(password);
  activity.setContentView(form);
});
```

**效果**：用户填好账号和密码、按键盘上的「完成」，登录成功后服务提示保存这个账号和密码；登录失败不提示。

## 对应的 Android API

`AutofillManager.commit()`。Java 的页面结束时系统自己结束填写，不用调它；这里登录成功后页面通常不结束，要调。

## 参见

- [`cancel()`](cancel.md)：结束这次填写，不保存
- [`autofillHints`](../view.md)：告诉服务每个输入框该填什么
- [`AutofillManager`](../autofill-manager.md#一次填写什么时候结束)：一次填写什么时候结束
