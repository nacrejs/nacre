---
type: reference
native: "android.view.View#measure"
---

# `View`：`measure()` 方法

**`measure()`** 方法按给的条件量一次视图要多大，返回量出来的宽和高，单位是 [dp](../units.md)。它不改视图排好的位置和大小。

## 语法

```
measure()
measure({ width, maxWidth, height, maxHeight })
```

### 参数

**`options`** 可选

一个对象，宽和高各给一个条件。整个不给、给 `null` 或 `undefined`，宽和高都不限。

| 成员 | 含义 |
| --- | --- |
| `width` | 宽就是这么多 dp |
| `maxWidth` | 宽最多这么多 dp，视图自己定要多宽 |
| `height` | 高就是这么多 dp |
| `maxHeight` | 高最多这么多 dp，视图自己定要多高 |

- 同一个方向上 `width` 和 `maxWidth` 只能给一个，`height` 和 `maxHeight` 也一样。
- 一个方向两个都不给，这个方向不限，视图要多大给多大。
- 成员的值是 `null` 或 `undefined` 当成没给。别的值照 `Number()` 转，`'64'` 是 64。
- 值不能是负数，0 可以。

### 返回值

一个冻结的对象 `{ width, height }`，单位是 dp。视图自由时返回 `null`。

### 异常

参数在视图自由时也照样检查。

**`TypeError`**

- `options` 不是对象，也不是 `null` / `undefined`：`Failed to execute 'measure' on 'View': parameter 1 is not of type 'object'.`
- 同一个方向两个都给了：`Failed to execute 'measure' on 'View': give width or maxWidth, not both`。
- 值转不成有限的数：`measure: maxHeight: expected a finite number, got NaN`。

**`RangeError`**

- 值是负数：`measure: height: -1 is negative`。

## 说明

量出来的大小由视图自己定，各类视图不一样：

- 普通的 `View` 没有内容。不限时量出来是它的最小尺寸（[`minimumWidth`](minimumwidth.md)、[`minimumHeight`](minimumheight.md)），给了上限时量出来就是上限。
- 给了 `width` / `height` 时量出来就是这么大，最小尺寸也不起作用。
- [`TextView`](../text-view.md) 按文字量：给 `maxWidth` 时文字在这个宽度里折行，量出来的高是折行之后的高。
- 容器按它的子视图量，子视图的 [`layout`](layout.md) 照常起作用。

`measure()` 只是问一次，不改排版：视图排好的 [`frame`](frame.md) 不变，下一次排版还是按它的 `layout` 来。

要知道视图排版之后实际多大，读 `frame`；要在放进去之前先知道它要多大（比如决定浮层往上弹还是往下弹），用 `measure()`。视图要先放进页面才能量。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const probe = new View();
  probe.minimumWidth = 40;
  probe.minimumHeight = 24;
  probe.layout = { width: 48, height: 48 };
  root.addView(probe);
  e.activity.contentView = root;
  const free = probe.measure();
  const exact = probe.measure({ width: 64, height: 16 });
  const capped = probe.measure({ maxWidth: 32, maxHeight: 200 });
  if (free === null || exact === null || capped === null) return;
  console.log(free.width, free.height);
  console.log(exact.width, exact.height);
  console.log(capped.width, capped.height);
});
```

**结果**：控制台输出 `40 24`（不限：最小尺寸）、`64 16`（就是这么大）、`32 200`（普通视图取满上限）。排完版之后 `probe.frame` 的宽高还是 `48`、`48`。

```js
const note = new TextView();
note.text = '一段比较长的说明文字，放不下一行时会折成几行。';
try {
  // @ts-expect-error 类型检查要求写对象
  note.measure(5);
} catch (err) {
  console.log(err instanceof TypeError);
}
console.log(note.measure({ maxWidth: 200 }));
```

**结果**：控制台先输出 `true`（参数不是对象），再输出 `null`：`note` 还没放进页面，量不了。

## 对应的 Android API

`View.measure(int widthMeasureSpec, int heightMeasureSpec)`，加上读结果的 `getMeasuredWidth()`、`getMeasuredHeight()`。Java 用 `MeasureSpec` 把模式和大小编进一个整数：`width` / `height` 是 `EXACTLY`，`maxWidth` / `maxHeight` 是 `AT_MOST`，不给是 `UNSPECIFIED`。这里直接返回量出来的大小，单位是 dp。Java 在排版之外调 `measure()`，父视图下一次排版可能沿用这次量的结果；这里不会，下一次排版还是按视图的 `layout` 来。

## 参见

- [`frame`](frame.md)：排版之后实际的位置和大小
- [`minimumWidth`](minimumwidth.md)、[`minimumHeight`](minimumheight.md)：最小尺寸
- [`layout`](layout.md)：视图在父视图里要多大
