---
type: reference
native: android.graphics.Typeface
status: partial
---

# `Typeface`

**`Typeface`** 表示一个字体：一个字体族，加上粗细和是不是斜体。把它写进 [`TextView`](text-view.md) 的 [`typeface`](text-view/typeface.md) 属性，文字就用这个字体画。

字体族是一组设计风格相同的字体，比如系统的无衬线字体、衬线字体、等宽字体。字号不属于字体，写在 `TextView` 的 [`textSize`](text-view/textsize.md) 上。

`Typeface` 对象不可变：拿到之后粗细和斜体都不能改。要换粗细，用 [`Typeface.create()`](typeface/create.md) 以它为基础再拿一个。它不是视图，不分自由和挂上，拿到就能用，可以同时写进很多个视图。它不派发事件。

**继承关系**：没有父类。

怎么给文字换字体、加粗，见指南[显示文字](../guides/text.md)。

## 构造函数

不能用 `new` 创建。`new Typeface()` 抛：

```
TypeError: Illegal constructor: Typeface is created by the system, not by new
```

字体对象从下面的静态属性和静态方法拿到。

## 静态属性

全部只读。每次读到同一个对象。

| 属性 | 说明 |
| --- | --- |
| [`Typeface.DEFAULT`](typeface/default.md) <small>只读</small> | 系统默认的字体，`TextView` 默认用它 |
| [`Typeface.SANS_SERIF`](typeface/sans_serif.md) <small>只读</small> | 系统的无衬线字体，和 `DEFAULT` 是同一个对象 |
| [`Typeface.SERIF`](typeface/serif.md) <small>只读</small> | 系统的衬线字体 |
| [`Typeface.MONOSPACE`](typeface/monospace.md) <small>只读</small> | 系统的等宽字体 |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`Typeface.create()`](typeface/create.md) | 按字体族、粗细、斜体拿一个字体 |
| [`Typeface.createFromAsset()`](typeface/createfromasset.md) | 读项目 `assets/` 目录里的字体文件 |
| [`Typeface.createFromFile()`](typeface/createfromfile.md) | 按绝对路径读手机上的字体文件，比如下载存下来的 |

## 实例属性

全部只读，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`weight`](typeface/weight.md) <small>只读</small> | 粗细，1 到 1000 |
| [`isItalic`](typeface/isitalic.md) <small>只读</small> | 是不是斜体 |

## 粗细

粗细是 1 到 1000 的整数，数越大越粗。400 是常规，700 是粗体。`Typeface.DEFAULT` 是 400。

字体文件本身带了哪几档粗细，由字体决定。

## 示例

### 标题用粗体，代码用等宽字体

从空白 App 开始，页面上显示一个粗体的标题和一行等宽字体的代码。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const title = new TextView();
  title.text = '安装';
  title.textSize = 24;
  title.typeface = Typeface.create(null, { weight: 700 });

  const code = new TextView();
  code.text = 'npm install @nacrejs/cli';
  code.typeface = Typeface.MONOSPACE;

  root.addView(title);
  root.addView(code);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**：状态栏下面是粗体的「安装」，下面一行是等宽字体的命令。

### 用项目里的字体文件

```js
// 文件在项目的 assets/fonts/brand.ttf
const brand = Typeface.createFromAsset('fonts/brand.ttf');
const brandBold = Typeface.create(brand, { weight: 700 });
console.log(brandBold.weight);
```

**结果**：控制台输出 `700`。`brand` 和 `brandBold` 可以写进任意多个 `TextView`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `Typeface.DEFAULT` | `Typeface.DEFAULT` |
| `Typeface.create("serif", Typeface.NORMAL)` | `Typeface.create('serif')` |
| `Typeface.create(Typeface.DEFAULT, Typeface.BOLD)` | `Typeface.create(Typeface.DEFAULT, { weight: 700 })` |
| `Typeface.create(tf, 300, true)` | `Typeface.create(tf, { weight: 300, italic: true })` |
| `Typeface.createFromAsset(getAssets(), "fonts/brand.ttf")` | `Typeface.createFromAsset('fonts/brand.ttf')` |
| `Typeface.createFromFile(new File(getFilesDir(), "brand.ttf"))` | `Typeface.createFromFile(application.fileSystem.files + '/brand.ttf')` |
| `tf.getWeight()` / `tf.isItalic()` | `tf.weight` / `tf.isItalic` |
| `tv.setTypeface(tf)` | `tv.typeface = tf` |

Java 的 `style`（`Typeface.BOLD`、`Typeface.ITALIC`）在 JS 里分成 `weight` 和 `italic` 两项。

## 参见

- [`TextView`](text-view.md)：用字体的视图，`typeface` 属性在它上面
- [`fontVariationSettings`](text-view/fontvariationsettings.md)：可变字体的轴，比如任意粗细
- [显示文字](../guides/text.md)：加粗、斜体、用项目里的字体文件
