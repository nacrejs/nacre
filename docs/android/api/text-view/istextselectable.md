---
type: reference
native: "android.widget.TextView#setTextIsSelectable"
---

# `TextView`：`isTextSelectable` 属性

**`isTextSelectable`** 属性表示用户能不能长按选中这段文字、再复制。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：用户长按文字时选中一段，可以拖动两端调整范围，系统弹出带「复制」的菜单。选中的文字背后涂上 [`highlightColor`](highlightcolor.md)。
- `false`：文字不能选中。
- 是 `true` 时，视图响应点按和长按，[`isClickable`](../view/isclickable.md)、[`isLongClickable`](../view/islongclickable.md) 写成 `false` 也挡不住，和先写哪个无关。这两项读回的还是写进去的值，`isTextSelectable` 不改它们。

### 写错时

不报错。值按真假值转换：`''` 得到 `false`，`1` 得到 `true`。

## 示例

```js
const orderNo = new TextView();
orderNo.text = '订单号 2026120500123';
orderNo.isTextSelectable = true;
console.log(orderNo.isTextSelectable);
```

**结果**：控制台输出 `true`。放进页面后，用户长按 `orderNo` 时选中文字，弹出系统的复制菜单。

```js
const code = new TextView();
code.text = 'A1B2-C3D4';
code.isTextSelectable = true;
code.isClickable = false;
code.isLongClickable = false;
console.log(code.isClickable, code.isLongClickable);
```

**结果**：控制台输出 `false false`。放进页面后，手指按住 `code` 时它照样进入按下状态（[`isPressed`](../view/ispressed.md) 变成 `true`），长按选中文字不受这两个 `false` 影响。

## 对应的 Android API

`TextView.setTextIsSelectable(boolean)` 和 `isTextSelectable()`。Java 的 `setTextIsSelectable(true)` 会顺手把视图改成可点、可长按，之后再写 `setLongClickable(false)` 就选不了了；Nacre 里 `isClickable`、`isLongClickable` 读回写进去的值，只要 `isTextSelectable` 是 `true` 就能选，和先后无关。

## 参见

- [`highlightColor`](highlightcolor.md)：选中的文字底下的颜色
- [`isLongClickable`](../view/islongclickable.md)：视图能不能长按
- [`EditText`](../edit-text.md)：能输入、也能选中的文字
- [显示文字](../../guides/text.md)
