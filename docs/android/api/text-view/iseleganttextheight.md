---
type: reference
native: "android.widget.TextView#setElegantTextHeight"
---

# `TextView`：`isElegantTextHeight` 属性

**`isElegantTextHeight`** 属性表示是否给上下伸得很高的文字留够空间。泰文这类文字的字形比拉丁字母高，系统的字体给它们备了两种字形：原样的，和为了跟拉丁字母一样高而压扁的。这个属性选用哪一种，并决定每行的上下留多少空间。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：Android 15 起是 `true`，Android 11 到 14 是 `false`。
- `true`：用原样的字形，每行的上下留出更多空间。
- `false`：用压扁的字形，行高和拉丁字母的行差不多。
- 从 Android 16 起，系统不理会这个属性，总是按 `true` 画。写 `false` 读回的是 `false`，但不起作用。

### 写错时

不报错。值按真假值转换：`1` 得到 `true`，`''` 得到 `false`。

## 示例

```js
const thai = new TextView();
thai.text = 'ภาษาไทย';
thai.textSize = 20;
thai.isElegantTextHeight = true;
console.log(thai.isElegantTextHeight);
```

**结果**：控制台输出 `true`。放进页面后，泰文按原样的字形画，行比 `false` 时高。Android 11 到 14 上才和默认不同。

## 对应的 Android API

`TextView.setElegantTextHeight(boolean)` 和 `isElegantTextHeight()`。默认值照 Java：App 的目标版本是 Android 15 及以上时，在 Android 15 起的系统上默认是 `true`；App 的目标版本是 Android 16 及以上时，在 Android 16 起的系统上 Java 不理会这个设置。Nacre 生成的 App 两个条件都满足。Java 从 Android 16（API 36）起把 `Paint` 上的这一对方法标成废弃。

## 参见

- [`isFallbackLineSpacing`](isfallbacklinespacing.md)：用到后备字体的行是否加高
- [`includeFontPadding`](includefontpadding.md)：第一行上面、最后一行下面的额外空间
- [`lineHeight`](lineheight.md)：行高
