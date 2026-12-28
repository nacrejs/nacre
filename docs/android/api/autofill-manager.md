---
type: reference
native: android.view.autofill.AutofillManager
status: partial
---

# `AutofillManager`

**`AutofillManager`** 表示一个页面的自动填充：读自动填充能不能用、开没开，告诉系统一次填写完成了还是放弃了，在用户要求时立刻请自动填充服务给出候选。

自动填充服务是用户在系统设置里选的一个程序，比如密码管理器。它记住用户填过的账号、密码、地址、信用卡，用户点进一个输入框时给出候选，选了就替用户填上；一次填写完成后，它提示用户把新填的内容存下来。

用户点进页面上一个服务要看的输入框时，系统自己开始一次填写，把页面上的表单交给服务。每个输入框里该填什么，用视图的 [`autofillHints`](view.md) 告诉服务；服务看不看一个视图，由视图的 [`importantForAutofill`](view.md) 决定。

每个页面有一个，从页面的 [`autofillManager`](activity.md) 拿到。

**继承关系**：`AutofillManager` 不继承别的类。

## 构造函数

不能用 `new` 创建。`new AutofillManager()` 抛 `TypeError: Illegal constructor: AutofillManager is created by the system, not by new`。用页面的 [`autofillManager`](activity.md)，同一个页面每次读到的是同一个对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`isEnabled`](autofill-manager/isenabled.md) <small>只读</small> | 自动填充对这个 App 开没开 |
| [`hasEnabledAutofillServices`](autofill-manager/hasenabledautofillservices.md) <small>只读</small> | 这个 App 自己是不是用户选的自动填充服务 |
| [`isAutofillSupported`](autofill-manager/isautofillsupported.md) <small>只读</small> | 这台手机支不支持自动填充 |

三个值都没有变化事件：Android 不通知它们变了。用户可能在系统设置里改，回到 App 时页面派发 [`resume`](activity.md)，在那里再读一次。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`commit()`](autofill-manager/commit.md) | 结束这次填写，算作完成：服务可以提示保存填的内容 |
| [`cancel()`](autofill-manager/cancel.md) | 结束这次填写，不保存 |
| [`requestAutofill()`](autofill-manager/requestautofill.md) | 立刻请服务给一个视图出候选，和用户自己要求填写一样 |

## 一次填写什么时候结束

页面结束时，系统结束这个页面上的填写。用 Nacre 写的 App，页面里的各个界面由 JS 用视图拼成：登录成功后换到下一个界面，页面并不结束，系统不知道这次填写已经完成。

所以表单提交成功后调 [`commit()`](autofill-manager/commit.md)，服务这时提示用户保存刚填的账号和密码。用户放弃这个表单（关掉登录界面、不登录了）时调 [`cancel()`](autofill-manager/cancel.md)，服务不提示保存。提交失败（比如密码错了）时两个都不调，用户改完再提交。

服务提示保存的样子由服务决定。

## 页面销毁之后

页面销毁之后，它的 `AutofillManager` 还在：`isEnabled`、`hasEnabledAutofillServices`、`isAutofillSupported` 读出销毁那一刻的值；`commit()`、`cancel()`、`requestAutofill()` 抛 `InvalidStateError`。

## 手机不支持自动填充时

手机不支持自动填充时（`isAutofillSupported` 是 `false`），三个值都是 `false`，三个方法什么都不做。参数写错、页面已经销毁时，方法照样抛异常。

## 示例

### 登录表单

从空白 App 开始。邮箱框和密码框告诉服务各自该填什么；登录成功后调 `commit()`。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const form = new LinearLayout(activity);
  form.orientation = 'vertical';

  const account = new EditText(activity);
  account.hint = '邮箱';
  account.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
  account.setSingleLine(true);
  account.autofillHints = ['emailAddress', 'username'];

  const password = new EditText(activity);
  password.hint = '密码';
  password.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
  password.autofillHints = ['password'];

  const submit = new TextView(activity);
  submit.text = '登录';
  submit.setTextSize(0, 36);
  submit.addEventListener('click', async () => {
    const response = await fetch('https://example.com/login', {
      method: 'POST',
      body: JSON.stringify({ account: account.text, password: password.text }),
    });
    if (response.ok) {
      activity.autofillManager.commit();
      console.log('登录成功');
    }
  });

  form.addView(account);
  form.addView(password);
  form.addView(submit);
  activity.setContentView(form);
});
```

**效果**

- 用户点进邮箱框，自动填充服务给出存过的账号；选一个，邮箱框和密码框都填上。
- 用户自己输入、登录成功后，控制台输出 `登录成功`，服务提示把这个账号和密码存下来。

### 让用户自己要求填写

自动填充开着时，在密码框下面显示「从密码管理器填写」，点它立刻给出候选。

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
    activity.autofillManager.requestAutofill(password);
  });

  page.addView(password);
  page.addView(fill);
  activity.setContentView(page);

  activity.addEventListener('resume', () => {
    fill.visibility = activity.autofillManager.isEnabled ? 'visible' : 'gone';
  });
});
```

**效果**

- 自动填充开着时显示「从密码管理器填写」，点它，服务给出存过的密码。
- 用户去系统设置里关掉自动填充、再回到 App，这行字藏起来。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `activity.getSystemService(AutofillManager.class)` | `activity.autofillManager` |
| `afm.isEnabled()` | `afm.isEnabled` |
| `afm.hasEnabledAutofillServices()` | `afm.hasEnabledAutofillServices` |
| `afm.isAutofillSupported()` | `afm.isAutofillSupported` |
| `afm.commit()` | `afm.commit()` |
| `afm.cancel()` | `afm.cancel()` |
| `afm.requestAutofill(view)` | `afm.requestAutofill(view)` |
| `view.setAutofillHints(View.AUTOFILL_HINT_PASSWORD)` | `view.autofillHints = ['password']` |
| `view.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO)` | `view.importantForAutofill = 'no'` |

Java 的 `AUTOFILL_HINT_*`、`IMPORTANT_FOR_AUTOFILL_*` 常量在这里写成字符串。

## 参见

- [`Activity`](activity.md)：`autofillManager` 挂在它上面
- [`autofillHints`](view.md)：一个视图里该填什么
- [`importantForAutofill`](view.md)：服务看不看一个视图
- [`EditText`](edit-text.md)：输入框
- [做一个输入框](../guides/text-input.md#动作键与表单跳转)
