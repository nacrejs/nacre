---
type: reference
native: "android.text.InputFilter#filter"
---

# `EditText`：`beforeinput` 事件

**`beforeinput`** 事件在用户的输入要改变输入框的内容之前派发：打字、删除、粘贴。监听器里调 `preventDefault()`，这次修改不做。

## 语法

```
field.addEventListener('beforeinput', (event) => { })
```

## 事件对象

[`BeforeInputEvent`](../before-input-event.md)。`type` 是 `'beforeinput'`，`target` 是这个输入框。另外带四个只读字段，说明这次修改要把哪一段换成什么：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`start`](../before-input-event/start.md) | 整数 | 要换掉的那一段从哪里开始，UTF-16 码元的下标 |
| [`end`](../before-input-event/end.md) | 整数 | 要换掉的那一段在哪里结束，不含这个位置。插入时等于 `start` |
| [`data`](../before-input-event/data.md) | 字符串 | 要换上去的文字。删除时是 `''` |
| [`isComposing`](../before-input-event/iscomposing.md) | 布尔值 | 输入法是不是正在组字 |

修改之后的内容是 `field.text.slice(0, start) + data + field.text.slice(end)`。

可以取消：`cancelable` 是 `true`。输入法正在组字时（`isComposing` 是 `true`）`cancelable` 是 `false`，调 `preventDefault()` 不起作用。

几种修改各是什么样：

| 用户做了什么 | `start`、`end` | `data` |
| --- | --- | --- |
| 在光标处打一个字 | 都是光标的位置 | 打的那个字 |
| 选中一段之后按删除键 | 选中的范围 | `''` |
| 粘贴 | 选中的范围；没选中时都是光标的位置 | 粘贴的全部内容 |

## 什么时候派发

- 用户的每次修改之前，当场派发。监听器执行时内容还没改，读 `field.text` 得到的是改之前的内容。监听器全部执行完，系统才决定改不改。
- 用户一个字一个字地打，每个字派发一次。在 Pixel 6（Android 17）上用 Gboard 打拼音时，拼音留在键盘自己的候选栏里，选了字才一次放进输入框：这时只派发一次，`data` 是选的那几个字，`isComposing` 是 `false`。
- 监听器调了 `preventDefault()`：这次修改不做，内容不变。删除也一样。同一个事件有几个监听器时，只要有一个调了，就不做。
- 用代码写 [`text`](text.md) 不派发。
- 在 [`maxLength`](maxlength.md) 截短之前派发：`data` 是用户要输入的全部文字。监听器没取消时，再按 `maxLength` 截。
- 在监听器里用代码写 `text` 或 [`selection`](selection.md)，要等这次修改做完才生效。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

### 只允许输入数字

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  if (/[^0-9]/.test(e.data)) {
    e.preventDefault();
  }
});
```

**效果**：放进页面后，用户打数字照常进去，打字母没有反应。删除照常，因为删除时 `data` 是空串。粘贴一段带字母的文字时整段都不进去。

### 看一次修改改了什么

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  console.log(e.start, e.end, JSON.stringify(e.data), field.text.length);
});
```

**效果**：放进页面后，在空的输入框里打 `ab`，控制台依次输出 `0 0 "a" 0` 和 `1 1 "b" 1`。选中这两个字再按删除键，输出 `0 2 "" 2`。

## 对应的 Android API

没有一一对应的 Java 方法。最接近的是用 `TextView.setFilters()` 装的 `InputFilter`：它的 `filter()` 在每次修改之前被调用，参数 `dstart`、`dend` 对应 `start`、`end`，`source` 里要换上去的那一段对应 `data`；返回原来那一段、不改内容，对应这里的 `preventDefault()`。组字对应 `Spanned.SPAN_COMPOSING` 标记。

## 参见

- [`BeforeInputEvent`](../before-input-event.md)：事件对象
- [`input`](input-event.md)：用户改完之后
- [`maxLength`](maxlength.md)：限制长度
- [做一个输入框](../../guides/text-input.md#只允许某些字符)
