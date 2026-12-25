---
type: reference
native: "android.view.View#setVisibility"
---

# `View`：`visibility` 属性

**`visibility`** 属性表示视图显示不显示，以及不显示时还占不占布局里的位置。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'visible'` | 显示 |
| `'invisible'` | 不画，但在布局里照样占着它的位置 |
| `'gone'` | 不画，也不占位置：父视图排版时当它不存在 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'visible'`。
- 隐藏的视图还在树上，`parent`、`children` 不变，监听器也还在。改回 `'visible'` 就又显示出来。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] visibility has no value "hidden"; expected one of: visible / invisible / gone, ignored
```

Java 的整数常量也是写错：写 `0` 得到 `visibility has no value "0"` 开头的警告。

## 示例

```js
const banner = new TextView();
banner.text = '网络不可用';
banner.visibility = 'gone';
console.log(banner.visibility);
```

**结果**：控制台输出 `gone`。放进页面后 `banner` 不显示，下面的视图往上补上它的位置。

```js
const spinner = new View();
spinner.visibility = 'invisible';
```

**效果**：`spinner` 不显示，但它的位置空着，别的视图不会挪过来。

## 对应的 Android API

`View.setVisibility(int)` 和 `getVisibility()`。`View.GONE` 写成 `'gone'`，其余同理。

## 参见

- [`alpha`](alpha.md)：只改透明度
- [枚举](../enums.md)：字符串取值和写错时的处理
