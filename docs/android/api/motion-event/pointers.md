---
type: reference
native: "android.view.MotionEvent#getPointerCount"
---

# `MotionEvent`：`pointers` 属性

**`pointers`** 只读属性是这次事件发生时屏幕上的每一根手指（Android 叫 pointer）：位置、按得多重、接触面积、编号和用什么在触摸。

## 值

冻结的数组，每一项是一根手指：

| 字段 | 说明 |
| --- | --- |
| `id` | 手指的编号，通常从 0 开始。同一根手指从按下到抬起编号不变 |
| `x`、`y` | 相对视图左上角的位置，单位 `px`，可能是小数 |
| `screenX`、`screenY` | 相对屏幕左上角的位置，单位 `px` |
| `pressure` | 按得多重，通常在 0 到 1 之间，也可能超过 1 |
| `size` | 接触面积，设备换算成的 0 到 1 之间的比例 |
| `touchMajor`、`touchMinor` | 手指和屏幕接触的椭圆的长轴、短轴，单位 `px` |
| `toolMajor`、`toolMinor` | 触摸工具本身的椭圆的长轴、短轴，单位 `px` |
| `orientation` | 椭圆的方向，弧度（与 Android 原生 `getOrientation()` 一致） |
| `toolType` | 用什么在触摸，见下表 |

`toolType` 的取值：

| 取值 | 含义 |
| --- | --- |
| `'finger'` | 手指 |
| `'stylus'` | 手写笔的笔尖 |
| `'eraser'` | 手写笔的橡皮擦一头 |
| `'mouse'` | 鼠标 |
| `'unknown'` | 系统不知道 |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 系统派发的事件里至少有一根手指。`touchend` 里包括正在抬起的那一根。
- 手指按下之后移到视图外面，这个视图照样收到事件，`x`、`y` 可能是负数，或者比视图的宽高大。
- 同一根手指在相邻两次事件里的下标可能不同（别的手指抬起之后）。要认出同一根手指，比较 `id`，不比较下标。
- 用 [`new MotionEvent()`](constructor.md) 创建时，数组里的每一项会被检查、补全默认值并冻结；没写 `pointers` 是 `[]`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const pad = new TextView(e.activity);
  pad.text = '按我';
  pad.addEventListener('touchstart', (ev) => {
    for (const p of ev.pointers) {
      console.log(p.id, p.x.toFixed(1), p.y.toFixed(1), p.screenX.toFixed(1), p.screenY.toFixed(1), p.toolType);
    }
  });
  e.activity.setContentView(pad);
});
```

**效果**：`pad` 放进页面后，用一根手指按下，控制台输出一行：`0`，相对 `pad` 的 `px` 位置，相对屏幕的 `px` 位置，`finger`。相对屏幕的 `screenY` 比 `y` 大，差的是 `pad` 上面的那一截。

## 对应的 Android API

`MotionEvent.getPointerCount()` 和按下标读的 `getPointerId(i)`、`getX(i)`、`getY(i)`、`getRawX(i)`、`getRawY(i)`、`getPressure(i)`、`getSize(i)`、`getTouchMajor(i)`、`getTouchMinor(i)`、`getToolMajor(i)`、`getToolMinor(i)`、`getOrientation(i)`、`getToolType(i)`。长度保持原生像素 `px`，`orientation` 保持原生弧度；`toolType` 是去掉 `TOOL_TYPE_` 前缀的字符串：`TOOL_TYPE_FINGER` 写成 `'finger'`。

## 参见

- [`actionIndex`](actionindex.md)：刚按下或刚抬起的是哪一根
- [`history`](history.md)：两次事件之间的采样
- [单位](../units.md)
