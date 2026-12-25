---
type: reference
native: "android.view.View#setScreenReaderFocusable"
---

# `View`：`isScreenReaderFocusable` 属性

**`isScreenReaderFocusable`** 属性让读屏（TalkBack）把这个视图当成一个整体停一次，把里面的内容一起念出来，不再一个子视图一个子视图地停。适合列表的一行、一张卡片这类由几个子视图拼成、要当成一样东西看的界面。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`false`。
- `true`：读屏停在这个视图上，一起念里面的内容。`false`：由系统决定。

### 写错时

不报错。值按真假值转换。

## 示例

```js
const row = new LinearLayout();
const name = new TextView();
name.text = '工资卡';
const balance = new TextView();
balance.text = '¥ 3,200.00';
row.addView(name);
row.addView(balance);
row.isScreenReaderFocusable = true;
console.log(row.isScreenReaderFocusable);
```

**结果**：控制台输出 `true`。放进页面后，读屏在这一行停一次，念「工资卡，¥ 3,200.00」。

## 对应的 Android API

`View.setScreenReaderFocusable(boolean)` 和 `isScreenReaderFocusable()`。

## 参见

- [让读屏念对你的界面](../../guides/accessibility.md)
