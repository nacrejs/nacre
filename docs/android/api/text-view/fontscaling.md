---
type: reference
native: "android.util.TypedValue#COMPLEX_UNIT_SP"
---

# `TextView`：`fontScaling` 属性

**`fontScaling`** 属性表示文字的大小是否跟着用户在系统设置里调的字体大小放大缩小。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：[`textSize`](textsize.md)、[`lineHeight`](lineheight.md)、[`firstBaselineToTopHeight`](firstbaselinetotopheight.md)、[`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md) 和 [`autoSize`](autosize.md) 里的字号跟着系统的字体大小放大缩小。写进去的数是系统字体大小为默认值时的 dp。
- `false`：这几项是固定的 dp，不管用户把系统字体调多大。
- 这几项读回的永远是写进去的数，不随系统的字体大小变化。实际画字用的字号读 [`resolvedTextSize`](resolvedtextsize.md)。
- 从 Android 14 起，放大不是按比例的，大字放大得少。在 Pixel 6（Android 17）上，系统字体调到 2 倍时，14 dp 的字画成 26 dp，100 dp 的字还是 100 dp。
- 用户改了系统的字体大小之后，运行时把页面上所有 `TextView` 的这几项按新的设置重新交给系统，代码不需要处理。之后才放进页面的视图，和已经在页面上的一样大。
- 系统的字体大小读页面配置的 [`fontScale`](../configuration/fontscale.md)，1 是默认值。

### 写错时

不报错。值按真假值转换：`'yes'` 得到 `true`，`0` 得到 `false`。

## 示例

```js
const price = new TextView();
price.text = '¥ 128.00';
price.textSize = 30;
price.fontScaling = false;
console.log(price.textSize, price.fontScaling);
```

**结果**：控制台输出 `30 false`。放进页面后，不管系统的字体调多大，`price` 都画成 30 dp。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const body = new TextView();
  body.text = '正文';
  activity.contentView = body;

  activity.addEventListener('configurationchange', () => {
    console.log(activity.configuration.fontScale, body.resolvedTextSize);
  });
});
```

**效果**：用户在系统设置里把字体调到 2 倍、回到 App 时，控制台输出 `2 26`（Pixel 6 上）。`body.textSize` 还是默认的 14。

## 对应的 Android API

`TextView.setTextSize(int unit, float size)` 的单位。`fontScaling` 是 `true` 时这几项用 `TypedValue.COMPLEX_UNIT_SP` 设，`false` 时用 `COMPLEX_UNIT_DIP`。Java 在系统字体大小变了之后不会重算已经设过的字号和行高，Nacre 由运行时重新设。

## 参见

- [`textSize`](textsize.md)：字号
- [`resolvedTextSize`](resolvedtextsize.md)：实际画字用的字号
- [单位](../units.md#字号dp跟着系统字号)
