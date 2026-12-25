---
type: reference
native: "android.view.View#setAccessibilityHeading"
---

# `View`：`isAccessibilityHeading` 属性

**`isAccessibilityHeading`** 属性把视图标成**标题**。用读屏（TalkBack）的用户可以从一个标题直接跳到下一个标题，快速找到页面上的各个部分。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`false`。
- `true`：是标题。`false`：不是。

### 写错时

不报错。值按真假值转换：`1` 得到 `true`，`0` 得到 `false`，字符串 `'false'` 不是空串，得到 `true`。

## 示例

```js
const section = new TextView();
section.text = '我的账户';
section.textSize = 20;
section.isAccessibilityHeading = true;
console.log(section.isAccessibilityHeading);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`View.setAccessibilityHeading(boolean)` 和 `isAccessibilityHeading()`。

## 参见

- [让读屏念对你的界面](../../guides/accessibility.md)
