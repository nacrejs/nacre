# 做一个输入框

这一篇讲怎么用 [`EditText`](../api/edit-text.md) 让用户输入文字：设外观和提示、读写内容、响应输入、选键盘的种类、处理键盘上的动作键、做一个表单、限制输入、用代码拿焦点和收起键盘。每个属性、方法和事件的细节在 [`EditText`](../api/edit-text.md) 的参考页。键盘挡住输入框时怎么办，见[跟着键盘移动界面](keyboard.md)。

## 推荐的做法

- **给输入框设背景和内边距。** 建出来的输入框没有背景，内边距是 0，放进页面后看不出哪里能点。
- **只要一行的输入框写 `isMultiline = false`。** 输入框默认是多行的，按回车会换行。
- **按内容设 `inputType`。** 数量、验证码用 `'number'`，密码用 `'password'`，邮箱用 `'email'`。
- **用 `imeAction` 和 `imeaction` 事件处理键盘上的动作键。** 表单里前面的输入框用 `'next'`，最后一个用 `'done'`，在 `imeaction` 里提交。
- **限制长度用 `maxLength`，过滤字符用 `beforeinput`。**
- **页面底部的输入框，自己跟着键盘移动。** 系统默认只把页面推到光标那一行露出来，见[跟着键盘移动界面](keyboard.md)。

## 第一个例子

从空白 App 开始，在页面顶上放一个输入框。用户每打一个字，下面那行字跟着变；按键盘上的「完成」键收起键盘。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 16;
  page.paddingEnd = 16;

  // 1. 输入框的外观：浅灰色的底、圆角、内边距
  const box = new GradientDrawable();
  box.color = '#f2f3f5';
  box.cornerRadius = 8;

  const field = new EditText();
  field.hint = '输入你的名字';   // 没有内容时显示的提示
  field.isMultiline = false;     // 只要一行，按回车不换行
  field.imeAction = 'done';      // 键盘上的动作键是「完成」
  field.textSize = 18;
  field.background = box;
  field.paddingStart = 12;
  field.paddingEnd = 12;
  field.paddingTop = 10;
  field.paddingBottom = 10;
  field.layout = { width: 'matchParent' };

  // 2. 一行字，显示输入的内容
  const greeting = new TextView();
  greeting.text = '你好';
  greeting.layout = { margin: { top: 12 } };

  // 3. 用户每改一次内容，更新那行字
  field.addEventListener('input', () => {
    greeting.text = field.text === '' ? '你好' : '你好，' + field.text;
  });

  // 4. 按「完成」时放掉焦点，键盘收起
  field.addEventListener('imeaction', () => {
    field.blur();
    console.log('输入的是：' + field.text);
  });

  // 5. 放进页面，避开状态栏
  page.addView(field);
  page.addView(greeting);
  activity.contentView = page;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 状态栏下面是一个浅灰色、圆角的输入框，里面是提示「输入你的名字」，下面一行字是「你好」。
- 点输入框，它拿到焦点，键盘从屏幕底部弹出来。
- 每打一个字，下面那行变成「你好，」加上框里的内容。内容删光后变回「你好」。
- 按键盘上的「完成」键，输入框失去焦点，键盘收起来，控制台输出 `输入的是：` 加上框里的内容。

下面每一节都在这个输入框上改。单独试某一节时，先写这一行：

```js
const field = new EditText();
```

## 新建的输入框是什么样

| 什么 | 新建时 |
| --- | --- |
| 内容 | 空字符串 |
| 提示 | 没有 |
| 背景 | 没有 |
| 内边距 | 0 |
| 字号 | 14 dp，和 `TextView` 一样 |
| 行数 | 多行，按回车换行 |
| 焦点 | 用户点它就能拿到 |

没有背景、内边距是 0，放进页面后只看得到文字和光标。所以先给它一个背景和内边距：

```js
const box = new GradientDrawable();
box.color = '#f2f3f5';
box.cornerRadius = 8;
field.background = box;
field.paddingStart = 12;
field.paddingEnd = 12;
field.paddingTop = 10;
field.paddingBottom = 10;
```

**效果**：输入框有了浅灰色、四角圆 8 dp 的底，文字离左右边 12 dp、离上下边 10 dp。

边框、渐变这些写法见[设置背景、圆角、边框和阴影](appearance.md)。

## 显示提示文字

```js
field.hint = '请输入手机号';
field.hintTextColor = '#999999';
```

**效果**：输入框没有内容时，显示灰色的「请输入手机号」；用户打字后提示消失。

提示不算内容：显示着提示时，`field.text` 是 `''`。写 `null` 去掉提示。提示的颜色默认是 `'#00000099'`，60% 不透明度的黑色。

## 读出和写入内容

```js
field.text = '张三';
const length = field.text.length;
field.selection = { start: length, end: length };
console.log(field.text);
```

**效果**：输入框里的内容换成「张三」，光标放在末尾，控制台输出 `张三`。

- `field.text` 是框里现在的全部内容。没有内容时是 `''`，不是 `null`。
- 输入框在页面上时，读到的是屏幕上现在的内容，包括用户刚打的字。
- 用代码写 `text` 之后，光标回到开头。要让用户接着在末尾打字，像上面这样再写一次 [`selection`](../api/edit-text/selection.md)。
- 用代码写 `text` 不派发 `input` 和 `beforeinput`，也不受 `maxLength` 和 `inputType` 的限制。

## 每次输入之后做事

```js
field.addEventListener('input', () => {
  console.log('现在是：' + field.text);
});
```

**效果**：用户每打一个字、删一个字，控制台输出一行现在的内容。

事件对象不带内容，内容从 `field.text` 读。监听器在内容改完之后执行，读到的是执行那一刻的内容。见 [`input`](../api/edit-text/input-event.md)。

## 只要一行

```js
field.isMultiline = false;
```

**效果**：按回车不换行，只派发 `imeaction`。内容只显示一行。

新建的输入框是多行的。多行时按回车，先派发 `imeaction`，没被取消就在光标处插入一个换行。`isMultiline` 只对文字类的 `inputType` 起作用，数字、电话号码、密码这些种类不管它写什么都是单行。

## 选键盘的种类

```js
field.inputType = 'number';
```

**效果**：用户打字母不进输入框，只有数字进得去。

常用的几种：

| 要输入什么 | `inputType` |
| --- | --- |
| 整数：数量、验证码 | `'number'` |
| 带小数点的数：金额 | `'decimal'` |
| 电话号码 | `'phone'` |
| 邮箱地址 | `'email'` |
| 网址 | `'uri'` |
| 密码 | `'password'` |
| 数字密码 | `'numberPassword'` |

全部 25 个取值见 [`inputType`](../api/edit-text/inputtype.md)。

> **注意**：`inputType` 只管用户在键盘上打的字。用代码写的 `text` 原样写进去：`'number'` 时写 `'a1b2'`，内容就是 `'a1b2'`。

## 做一个密码框

```js
field.hint = '密码';
field.inputType = 'password';
```

**效果**：打的每个字显示成圆点，输入框只有一行。`field.text` 读到的是真实的内容。

### 让用户切换显示明文

```js
const toggle = new TextView();
toggle.text = '显示';
toggle.addEventListener('click', () => {
  const hidden = field.inputType === 'password';
  field.inputType = hidden ? 'visiblePassword' : 'password';
  toggle.text = hidden ? '隐藏' : '显示';
});
```

**效果**：`toggle` 放进页面后，点一下，框里的圆点变成真实的文字，`toggle` 上的字变成「隐藏」；再点一下变回圆点。

## 关掉自动大写、纠错和候选词

账号、验证码这类不是自然语言的内容，键盘的自动修正会帮倒忙。

```js
field.autoCapitalize = 'none';
field.isAutoCorrectEnabled = false;
field.isSuggestionsEnabled = false;
```

**效果**：键盘不自动大写、不自动纠错，按键上方不出现候选词。键盘照不照做由用户装的输入法决定。

新建的输入框 `autoCapitalize` 是 `'none'`、`isAutoCorrectEnabled` 是 `false`，所以前两行写的就是默认值；`isSuggestionsEnabled` 默认是 `true`。这三个属性只对文字类的 `inputType` 起作用。

## 键盘上的动作键

键盘右下角的动作键由 [`imeAction`](../api/edit-text/imeaction.md) 决定。用户按下它时，输入框派发 [`imeaction`](../api/edit-text/imeaction-event.md)。

```js
field.isMultiline = false;
field.imeAction = 'search';
field.addEventListener('imeaction', (e) => {
  e.preventDefault();
  field.blur();
  console.log('搜索：' + field.text);
});
```

**效果**：动作键是「搜索」。用户按下它，键盘收起，控制台输出 `搜索：` 加上框里的内容。

没有监听器调 `preventDefault()` 时，系统做这个键默认的动作：

| `imeAction` | 默认的动作 |
| --- | --- |
| `'next'` | 焦点移到下一个能拿焦点的视图 |
| `'done'` | 键盘收起 |
| `'search'`、`'go'`、`'send'` | 单行的输入框：焦点移到下一个能拿焦点的视图 |

所以搜索框、发送框要在监听器里调 `preventDefault()`，自己做搜索、发送，再决定焦点去哪。

动作键配单行的输入框用：多行的输入框上按回车，默认的动作是换行。

## 做一个表单

前面的输入框按「下一项」跳到下一个，最后一个按「完成」提交：

```js
application.addEventListener('activitycreate', (e) => {
  const form = new LinearLayout();
  form.orientation = 'vertical';

  const account = new EditText();
  account.hint = '邮箱';
  account.inputType = 'email';
  account.isMultiline = false;
  account.isSuggestionsEnabled = false;
  account.imeAction = 'next';

  const password = new EditText();
  password.hint = '密码';
  password.inputType = 'password';
  password.imeAction = 'done';
  password.addEventListener('imeaction', (ev) => {
    ev.preventDefault();
    password.blur();
    console.log('登录：' + account.text);
  });

  form.addView(account);
  form.addView(password);
  e.activity.contentView = form;
});
```

**效果**

- 在邮箱框里按「下一项」，焦点移到密码框。
- 在密码框里按「完成」，键盘收起，控制台输出 `登录：` 加上填的邮箱。

`'email'` 是文字类，默认是多行的，所以要写 `isMultiline = false`；`'password'` 本来就是单行。

## 限制长度

```js
field.maxLength = 11;
```

**效果**：用户最多打 11 个字符，再打的不进去；一次打进的几个字超出时，超出的部分被截掉。

- 按 UTF-16 码元数，和 JS 字符串的 `length` 一样，表情符号这类字符算 2。
- 用代码写的 `text` 不截。
- 写 `null` 是不限。

## 只允许某些字符

在 [`beforeinput`](../api/edit-text/beforeinput-event.md) 里检查要输入的文字，不合要求就调 `preventDefault()`：

```js
field.addEventListener('beforeinput', (e) => {
  if (/[^0-9.]/.test(e.data)) {
    e.preventDefault();
  }
});
```

**效果**：用户只能打数字和小数点，打别的字没有反应。删除照常，因为删除时 `e.data` 是空串。

- `beforeinput` 在内容改之前当场派发，被拦下的字不会先显示出来。
- `e.start`、`e.end` 是要换掉的那一段，`e.data` 是要换上去的文字。改完之后的内容是 `field.text.slice(0, e.start) + e.data + field.text.slice(e.end)`。
- 输入法正在输入框里组字时（`e.isComposing` 是 `true`），事件不能取消。在 Pixel 6 上，Gboard 打拼音时不在输入框里组字，选了字才一次放进来。

## 光标和选中的文字

```js
field.text = 'hello world';
field.selection = { start: 0, end: 5 };
const { start, end } = field.selection;
console.log(field.text.slice(start, end));
```

**效果**：选中 `hello`，控制台输出 `hello`。

- [`selection`](../api/edit-text/selection.md) 是 `{ start, end }`，UTF-16 码元的下标。`start` 等于 `end` 时只有一个光标。
- 写超过内容长度的下标，改成内容的长度。负数、`start` 比 `end` 大抛 `RangeError`。
- 光标或选区变了时派发 [`selectionchange`](../api/edit-text/selectionchange-event.md)，用代码写 `selection` 也派发：

```js
field.addEventListener('selectionchange', () => {
  console.log(field.selection.start, field.selection.end);
});
```

**效果**：用户移动光标、打字，以及代码写 `selection` 之后，控制台输出新的选区。

## 用代码拿焦点和收起键盘

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  field.isMultiline = false;
  const edit = new TextView();
  edit.text = '修改';
  const done = new TextView();
  done.text = '完成';

  edit.addEventListener('click', () => {
    field.focus();
  });
  done.addEventListener('click', () => {
    field.blur();
  });

  root.addView(field);
  root.addView(edit);
  root.addView(done);
  e.activity.contentView = root;
});
```

**效果**：点「修改」，输入框拿到焦点，键盘弹出来；点「完成」，输入框失去焦点，键盘收起来。

- [`focus()`](../api/view/focus.md) 返回有没有拿到焦点。输入框默认能拿到。
- [`blur()`](../api/view/blur.md) 放掉焦点；放掉的是输入框的焦点时，键盘收起来。
- 输入框还没放进页面时，两个方法都抛 `InvalidStateError`。
- 现在有没有焦点读 [`isFocused`](../api/view/isfocused.md)；变化时派发 [`focus`](../api/view/focus-event.md) 和 [`blur`](../api/view/blur-event.md) 事件。

### 点空白处收起键盘

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  field.hint = '备注';
  root.addView(field);
  root.addEventListener('click', () => {
    field.blur();
  });
  e.activity.contentView = root;
});
```

**效果**：用户点输入框以外的空白处，输入框失去焦点，键盘收起。

## 拿到焦点时不弹键盘

用 App 自己做的数字面板代替系统键盘时，关掉 [`showSoftInputOnFocus`](../api/edit-text/showsoftinputonfocus.md)：

```js
field.showSoftInputOnFocus = false;
const seven = new TextView();
seven.text = '7';
seven.addEventListener('click', () => {
  field.text = field.text + '7';
  const length = field.text.length;
  field.selection = { start: length, end: length };
});
```

**效果**：输入框拿到焦点时，系统键盘不弹出来；点自己做的「7」，框里多一个 7，光标在最后。

用代码写 `text` 不派发 `input`。数字面板改完内容后要做的事，直接写在按键的监听器里。

## 拿到焦点时换个样子

```js
const box = new GradientDrawable();
box.color = '#f2f3f5';
box.cornerRadius = 8;
field.background = box;
field.addEventListener('focus', () => {
  box.strokeWidth = 2;
  box.strokeColor = '#3366cc';
});
field.addEventListener('blur', () => {
  box.strokeWidth = 0;
});
```

**效果**：输入框拿到焦点时出现一圈 2 dp 的蓝色边框，失去焦点时边框消失。

`focus`、`blur` 不在焦点变化的当场派发，当前的代码执行完之后才执行监听器。

## 参见

- [`EditText`](../api/edit-text.md)：全部属性和事件
- [`BeforeInputEvent`](../api/before-input-event.md)、[`ImeActionEvent`](../api/ime-action-event.md)：两个事件对象
- [`View`](../api/view.md)：`focus()`、`blur()`、`focusable`
- [跟着键盘移动界面](keyboard.md)：不让键盘挡住输入框
- [显示文字](text.md)：字号、颜色、字体，输入框上一样用
