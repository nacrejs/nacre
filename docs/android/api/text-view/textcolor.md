---
type: reference
native: "android.widget.TextView#setTextColor"
---

# `TextView`：`textColor` 属性

**`textColor`** 属性是文字的颜色。

## 值

[颜色](../colors.md)字符串：`'#rgb'`、`'#rrggbb'`、`'#rrggbbaa'`、`'rgb()'`、`'rgba()'`、`'transparent'` 等。

- 可读：是。读回的是写进去的字符串，大小写和空格都不变：写 `'#369'` 读回 `'#369'`。
- 可写：是。视图自由时也能写。
- 默认值：`'#000000de'`，不透明度约 87% 的黑色。
- 颜色是一个固定的值：不随系统的深色模式变化，视图禁用（[`isEnabled`](../view/isenabled.md) 是 `false`）时也不会自动变浅。要跟着深色模式换颜色，在页面的 [`configurationchange`](../activity/configurationchange-event.md) 事件里重新写。

### 写错时

不是合法的颜色：不抛异常，控制台输出一条警告，值不变。比如：

```
[Nacre] textColor: "nope" is not a valid color, ignored
```

颜色名（`'red'`）、`null`、空字符串也是写错，处理方式一样。

## 示例

```js
const label = new TextView();
label.text = '次要说明';
label.textColor = '#666666';
console.log(label.textColor);
```

**结果**：控制台输出 `#666666`。放进页面后文字是灰色的。

```js
const hint = new TextView();
hint.textColor = '#336699';
hint.textColor = 'red';
console.log(hint.textColor);
```

**结果**：控制台先输出警告 `[Nacre] textColor: "red" is not a valid color, ignored`，再输出 `#336699`。

## 对应的 Android API

`TextView.setTextColor(int)` 和 `getCurrentTextColor()`。JS 里颜色是字符串，读回写进去的那个字符串，不是 Java 的整数。

## 参见

- [颜色](../colors.md)：颜色的写法和写错时的处理
- [`highlightColor`](highlightcolor.md)：选中的文字底下的颜色
- [`textShadow`](textshadow.md)：文字的阴影
