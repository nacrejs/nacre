---
type: reference
native: "-[UIButton titleColorForState:]"
---

# `UIButton`：`titleColorForState()` 方法

**`titleColorForState()`** 方法返回按钮在某个状态下使用的文字颜色。

## 语法

```
titleColorForState(state)
```

### 参数

**`state`**

一个状态名，字符串：`'normal'`、`'highlighted'`、`'disabled'`、`'selected'`、`'focused'` 之一。

和设置的方法不同，这里只能传一个状态名，不能传数组。

### 返回值

[`UIColor`](../ui-color.md) 对象，或者 `null`。返回给该状态设置的 `UIColor` 对象。

这个状态没有单独设过时，返回 `normal` 状态的那一个。`normal` 也没设过时返回 `null`。

### 异常

**`TypeError`**

`state` 不是上面的状态名之一。

## 示例

```js
const button = UIButton.buttonWithType('system');
button.setTitleColor(UIColor.systemRedColor, { forState: ['normal'] });
console.log(button.titleColorForState('normal') === UIColor.systemRedColor);
```

**结果**：输出 `true`。

## 对应的 iOS API

`-[UIButton titleColorForState:]`。

## 参见

- [`setTitleColor()`](settitlecolor.md)
- [`current…` 属性](../ui-button.md#实例属性)：读按钮此刻显示的那一个
