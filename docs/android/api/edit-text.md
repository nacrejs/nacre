---
type: reference
native: android.widget.EditText
status: partial
---

# `EditText`

**`EditText`** 表示一个让用户输入文字的输入框。用户点它，它拿到焦点，屏幕底部弹出键盘，用户打的字进入它的内容。

`EditText` 是 [`TextView`](text-view.md) 的子类，有 `TextView` 的全部属性：字号、颜色、字体、行数这些管文字怎么显示的属性，用法和 `TextView` 一样。`EditText` 自己加的是输入的部分：用户会改的内容和选区、提示文字、键盘的种类和动作键，以及内容改之前、改之后的事件。拿焦点、放掉焦点的 `focus()`、`blur()` 和 `focusable` 在 [`View`](view.md) 上，所有视图都有。

输入法（IME）是系统里负责打字的程序，屏幕底部弹出的键盘就是它的界面。用户可以在系统设置里换用别的输入法，所以键盘长什么样、某些设置照不照做，由用户装的输入法决定。

**继承关系**：`EventTarget` → [`View`](view.md) → [`TextView`](text-view.md) → `EditText`

怎么做输入框、处理动作键、限制输入，见指南[做一个输入框](../guides/text-input.md)。键盘挡住内容时怎么办，见[跟着键盘移动界面](../guides/keyboard.md)。

## 构造函数

[`EditText()`](edit-text/constructor.md)

创建一个自由的 `EditText`，内容是空的。

## 实例属性

还继承 [`TextView`](text-view.md) 和 [`View`](view.md) 的属性。输入框常用的继承属性是 `textSize`、`textColor`、`maxLines`、`background`、`layout`、四个内边距，焦点的 [`focusable`](view/focusable.md) 和 [`isFocused`](view/isfocused.md)，拿到焦点时全选的 [`selectAllOnFocus`](text-view/selectallonfocus.md)，以及光标和选择柄的样子 [`textCursorDrawable`](text-view/textcursordrawable.md)、[`textSelectHandle`](text-view/textselecthandle.md)。

内容：

| 属性 | 说明 |
| --- | --- |
| [`text`](edit-text/text.md) | 输入框里的内容，用户会改 |
| [`selection`](edit-text/selection.md) | 选中的范围，或者光标的位置，用户会改 |
| [`maxLength`](edit-text/maxlength.md) | 用户最多能输入几个字符 |

提示：

| 属性 | 说明 |
| --- | --- |
| [`hint`](edit-text/hint.md) | 没有内容时显示的提示文字 |
| [`hintTextColor`](edit-text/hinttextcolor.md) | 提示文字的颜色 |

键盘：

| 属性 | 说明 |
| --- | --- |
| [`inputType`](edit-text/inputtype.md) | 输入的种类：普通文字、数字、电话号码、密码…… |
| [`isMultiline`](edit-text/ismultiline.md) | 能不能输入多行 |
| [`autoCapitalize`](edit-text/autocapitalize.md) | 键盘自动把哪些字母打成大写 |
| [`isAutoCorrectEnabled`](edit-text/isautocorrectenabled.md) | 键盘是否自动纠正拼写 |
| [`isSuggestionsEnabled`](edit-text/issuggestionsenabled.md) | 键盘是否显示候选词 |
| [`imeAction`](edit-text/imeaction.md) | 键盘上的动作键：搜索、下一项、完成…… |
| [`imeHintLocales`](edit-text/imehintlocales.md) | 希望键盘为这个输入框准备的语言 |
| [`showSoftInputOnFocus`](edit-text/showsoftinputonfocus.md) | 拿到焦点时是否弹出键盘 |

光标：

| 属性 | 说明 |
| --- | --- |
| [`isCursorVisible`](edit-text/iscursorvisible.md) | 是否显示光标 |

## 实例方法

`EditText` 没有自己的方法。拿焦点、放掉焦点用继承自 [`View`](view.md) 的方法：

| 方法 | 说明 |
| --- | --- |
| [`focus()`](view/focus.md) | 拿到焦点，弹出键盘 |
| [`blur()`](view/blur.md) | 放掉焦点，收起键盘 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`beforeinput`](edit-text/beforeinput-event.md) | 用户要改内容，改之前。可以取消 |
| [`input`](edit-text/input-event.md) | 用户改了内容之后 |
| [`selectionchange`](edit-text/selectionchange-event.md) | 光标移动了，或者选中的范围变了 |
| [`imeaction`](edit-text/imeaction-event.md) | 用户按了键盘上的动作键，或者硬件键盘的回车键。可以取消 |

继承自 [`View`](view.md) 的常用事件：

| 事件 | 什么时候派发 |
| --- | --- |
| [`focus`](view/focus-event.md) | 拿到焦点之后 |
| [`blur`](view/blur-event.md) | 失去焦点之后 |

## 焦点和键盘

输入框拿到焦点才接收键盘打的字。

- 用户点输入框，或者代码调 [`focus()`](view/focus.md)，输入框拿到焦点。[`showSoftInputOnFocus`](edit-text/showsoftinputonfocus.md) 是 `true`（默认）时，键盘从屏幕底部弹出来。
- 代码调 [`blur()`](view/blur.md)，输入框放掉焦点，键盘收起来。
- 键盘弹出时盖住页面下面的部分。页面里没有能滚动的容器时，系统默认把整个页面往上推，推到光标那一行露出来为止。要让整个输入框和它下面的按钮都露出来，见[跟着键盘移动界面](../guides/keyboard.md)。

## 用户会改的属性

[`text`](edit-text/text.md) 和 [`selection`](edit-text/selection.md) 用户也会改：

- 输入框在页面上时，读到的是屏幕上现在的内容和选区。
- 从页面上拿下来时，那一刻的内容和选区留在 JS 里，放回页面时照样设回去。
- 用代码写 `text` 不派发 `beforeinput` 和 `input`，写完之后光标回到开头。

## 和别的视图不一样的默认值

| 属性 | 输入框上的默认值 | 别的视图上的默认值 |
| --- | --- | --- |
| [`isClickable`](view/isclickable.md) | `true` | `false` |
| [`isLongClickable`](view/islongclickable.md) | `true` | `false` |
| [`focusable`](view/focusable.md) | `'focusableInTouchMode'`：用户点它就能拿到焦点 | `'auto'` |
| [`isLocalePreferredLineHeightForMinimumUsed`](text-view/islocalepreferredlineheightforminimumused.md)（Android 15 起） | `true` | `false`（`TextView` 上） |

输入框建出来没有背景，内边距是 0。它在页面上是什么样，由 `background` 和四个内边距决定。

## 示例

### 页面上的一个输入框

从空白 App 开始，在页面顶上放一个输入框。用户每打一个字，下面那行字跟着变；按键盘上的「完成」键收起键盘。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;

  const box = new GradientDrawable();
  box.color = '#f2f3f5';
  box.cornerRadius = 8;

  const field = new EditText();
  field.hint = '输入你的名字';
  field.isMultiline = false;
  field.imeAction = 'done';
  field.textSize = 18;
  field.background = box;
  field.paddingStart = 12;
  field.paddingEnd = 12;
  field.paddingTop = 10;
  field.paddingBottom = 10;
  field.layout = { width: 'matchParent' };

  const greeting = new TextView();
  greeting.text = '你好';
  greeting.layout = { margin: { top: 12 } };

  field.addEventListener('input', () => {
    greeting.text = field.text === '' ? '你好' : '你好，' + field.text;
  });
  field.addEventListener('imeaction', () => {
    field.blur();
  });

  root.addView(field);
  root.addView(greeting);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 状态栏下面是一个浅灰色、圆角的输入框，里面是提示「输入你的名字」，下面一行字是「你好」。
- 点输入框，它拿到焦点，键盘从屏幕底部弹出来。
- 每打一个字，下面那行变成「你好，」加上框里的内容。
- 按键盘上的「完成」键，输入框失去焦点，键盘收起来。

### 只能输入数字，最多 6 位

```js
const code = new EditText();
code.hint = '验证码';
code.inputType = 'number';
code.maxLength = 6;
```

**效果**：放进页面后，用户打字母不进输入框，打到第 6 位数字之后再打的也不进去。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new EditText(context)` | `new EditText()` |
| `et.getText().toString()` | `et.text` |
| `et.setHint("Name")` | `et.hint = 'Name'` |
| `et.setSelection(0, 5)` | `et.selection = { start: 0, end: 5 }` |
| `et.setInputType(InputType.TYPE_CLASS_NUMBER)` | `et.inputType = 'number'` |
| `et.setInputType(TYPE_CLASS_TEXT \| TYPE_TEXT_FLAG_MULTI_LINE)` | `et.inputType = 'text'; et.isMultiline = true` |
| `et.setImeOptions(EditorInfo.IME_ACTION_SEARCH)` | `et.imeAction = 'search'` |
| `et.setImeHintLocales(LocaleList.forLanguageTags("fr-FR"))` | `et.imeHintLocales = ['fr-FR']` |
| `et.setFilters(new InputFilter[] { new InputFilter.LengthFilter(6) })` | `et.maxLength = 6` |
| `et.addTextChangedListener(watcher)` | `et.addEventListener('input', …)` |
| `et.setOnEditorActionListener(listener)` | `et.addEventListener('imeaction', …)` |
| `et.requestFocus()` | `et.focus()` |
| `et.clearFocus()` | `et.blur()` |

## 参见

- [做一个输入框](../guides/text-input.md)：外观、表单、动作键、限制输入
- [跟着键盘移动界面](../guides/keyboard.md)：不让键盘挡住内容
- [`TextView`](text-view.md)：管文字怎么显示的属性
- [`BeforeInputEvent`](before-input-event.md)、[`ImeActionEvent`](ime-action-event.md)：两个事件对象
