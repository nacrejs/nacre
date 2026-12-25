---
type: reference
native: "android.widget.TextView#setPaintFlags"
---

# `TextView`：`isUnderlineText` 属性

**`isUnderlineText`** 属性表示是否在文字下面画一条下划线。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：每一行文字下面都有一条下划线。
- `false`：没有下划线。
- 可以和 [`isStrikeThruText`](isstrikethrutext.md) 同时是 `true`。

### 写错时

不报错。值按真假值转换：`0` 得到 `false`，`'yes'` 得到 `true`。

## 示例

```js
const link = new TextView();
link.text = '查看用户协议';
link.textColor = '#3366cc';
link.isUnderlineText = true;
link.addEventListener('click', () => {
  console.log('打开协议');
});
```

**效果**：放进页面后，「查看用户协议」是带下划线的蓝字，点一下控制台输出 `打开协议`。

## 对应的 Android API

`TextView.setPaintFlags(int)` 里的 `Paint.UNDERLINE_TEXT_FLAG`。JS 里一个标志是一个布尔属性，不用按位或。

## 参见

- [`isStrikeThruText`](isstrikethrutext.md)：删除线
- [`textColor`](textcolor.md)：文字的颜色
- [`click`](../view/click-event.md)：点击事件
