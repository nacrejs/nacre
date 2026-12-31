# 做一个输入框

这一篇讲怎么用 [`EditText`](../api/edit-text.md) 让用户输入文字：设外观和提示、读写内容与选区、响应 `input` 事件、用 [`InputType`](../api/input-type.md) 选键盘类型、用 [`EditorInfo`](../api/editor-info.md) 与 `editoraction` 事件处理动作键、限制长度，以及控制焦点和软键盘。

## 推荐的做法

- **给输入框设背景和内边距。** 默认没有背景和内边距，设上 [`GradientDrawable`](../api/gradient-drawable.md) 和 `setPadding(...)` 更容易看清可点击范围。
- **单行输入框调用 `setSingleLine(true)`**，并配合 `imeOptions = EditorInfo.IME_ACTION_DONE`（或 `IME_ACTION_SEARCH`、`IME_ACTION_NEXT`）。
- **按输入内容设置 `inputType` 位标志**：数字用 `InputType.TYPE_CLASS_NUMBER`，密码用 `InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD`，邮箱用 `InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS`。
- **在 `editoraction` 监听器里调用 `event.preventDefault()`** 拦截默认动作，自己执行搜索、提交或收起键盘。
- **限制输入长度用 `maxLength`**。

## 第一个例子

从空白 App 开始，在页面顶上放一个单行输入框；每次输入时同步更新下面一行提示，按「完成」键后收起软键盘。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const px = (dp) => Math.round(dp * activity.density);

  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(px(16), px(24), px(16), px(16));

  const box = new GradientDrawable();
  box.setColor(Color.parseColor('#f2f3f5'));
  box.cornerRadius = px(8);

  const field = new EditText(activity);
  field.hint = '输入你的名字';
  field.setSingleLine(true);
  field.imeOptions = EditorInfo.IME_ACTION_DONE;
  field.textSize = px(18);
  field.background = box;
  field.setPadding(px(12), px(10), px(12), px(10));
  field.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);

  const greeting = new TextView(activity);
  greeting.text = '你好';
  const greetingLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  greetingLp.topMargin = px(12);
  greeting.layoutParams = greetingLp;

  field.addEventListener('input', (ev) => {
    greeting.text = ev.text === '' ? '你好' : '你好，' + ev.text;
  });

  field.addEventListener('editoraction', (ev) => {
    ev.preventDefault();
    activity.hideSoftInput(field);
    field.clearFocus();
  });

  page.addView(field);
  page.addView(greeting);
  activity.setContentView(page);
});
```

## 提示文字与颜色

```js
field.hint = '请输入手机号';
field.hintTextColor = Color.parseColor('#999999');
```

没有内容时 `field.text` 为空字符串 `''`。

## 读写内容、监听 `input` 与选区

`input` 事件底层绑定的是 Android 的 `TextWatcher`：用户打字、代码赋值 `field.text` 或修改 `field.inputType` 等原生会重建文本缓冲区的操作，都会立即同步派发 [`InputEvent`](../api/input-event.md)。如果初始化或切换 `inputType` 时不希望处理回调，请在添加 `input` 监听之前设置好 `inputType`，或在回调里自行判断文本是否真的发生变化：

```js
field.addEventListener('input', (e) => {
  console.log('当前内容：', e.text);
});

field.text = 'hello world';
field.setSelection(1, 4); // 选中 'ell'
console.log(field.selectionStart, field.selectionEnd); // 1 4
```

也可以通过 `field.selection = { start: 2, end: 5 }` 读写选区，或调用 `field.selectAll()` 全选；`start > end` 或负下标会抛 `RangeError`。

## 选键盘类型与密码输入

使用 [`InputType`](../api/input-type.md) 常量组合：

```js
// 数字输入
field.inputType = InputType.TYPE_CLASS_NUMBER;

// 带小数点的有符号数字
field.inputType = InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED;

// 邮箱输入
field.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;

// 密码输入与明文切换
field.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
const toggle = new TextView(activity);
toggle.text = '显示';
toggle.addEventListener('click', () => {
  const masked = (field.inputType & InputType.TYPE_TEXT_VARIATION_PASSWORD) !== 0;
  field.inputType = masked
    ? (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD)
    : (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
  toggle.text = masked ? '隐藏' : '显示';
});
```

## 动作键与表单跳转

```js
const search = new EditText(activity);
search.setSingleLine(true);
search.imeOptions = EditorInfo.IME_ACTION_SEARCH;
search.addEventListener('editoraction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    activity.hideSoftInput(search);
    console.log('搜索：', search.text);
  }
});
```

## 限制最大长度与输入法语言提示

```js
field.maxLength = 11;          // 传 null 取消限制；负数抛 RangeError
field.imeHintLocales = ['zh-CN', 'en-US'];
```

## 焦点与软键盘控制

```js
field.isFocusableInTouchMode = true;
field.requestFocus();
console.log(activity.currentFocus === field); // true

activity.showSoftInput(field);
activity.hideSoftInput(field);
field.clearFocus();
```

用自定义键盘面板代替系统软键盘时，可把 `field.showSoftInputOnFocus = false`，并按需设置 `field.isCursorVisible`。

## 参见

- [`EditText`](../api/edit-text.md)
- [`TextView`](../api/text-view.md)
- [`InputType`](../api/input-type.md)
- [`EditorInfo`](../api/editor-info.md)
- [`InputEvent`](../api/input-event.md)
- [`EditorActionEvent`](../api/editor-action-event.md)
- [跟着键盘移动界面](keyboard.md)
- [显示文字](text.md)
