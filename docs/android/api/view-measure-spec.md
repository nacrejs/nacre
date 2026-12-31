---
type: reference
native: android.view.View.MeasureSpec
---

# `ViewMeasureSpec`

**`ViewMeasureSpec`** 对应 Android `View.MeasureSpec`，用于在调用 [`View.measure()`](view.md#实例方法) 时打包和解析测量规格。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。

## 静态常量

| 常量 | 说明 |
| --- | --- |
| `UNSPECIFIED` | 不限制尺寸 |
| `EXACTLY` | 精确尺寸 |
| `AT_MOST` | 最大不超过指定尺寸 |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `makeMeasureSpec(size, mode)` | 按像素大小 `size` 和模式 `'unspecified' \| 'exactly' \| 'atMost'` 生成测量规格整数 |
| `getMode(measureSpec)` | 解析测量模式，返回 `'unspecified' \| 'exactly' \| 'atMost'` |
| `getSize(measureSpec)` | 解析测量规格里的像素尺寸 |

## 示例

```js
const wSpec = ViewMeasureSpec.makeMeasureSpec(320, 'exactly');
const hSpec = ViewMeasureSpec.makeMeasureSpec(480, 'atMost');
view.measure(wSpec, hSpec);
console.log(view.measuredWidth, view.measuredHeight);
```

## 对应的 Android API

`android.view.View.MeasureSpec`。

## 参见

- [`View`](view.md)
