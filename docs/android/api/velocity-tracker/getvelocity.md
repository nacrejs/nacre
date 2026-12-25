---
type: reference
native: "android.view.VelocityTracker#computeCurrentVelocity"
---

# `VelocityTracker`：`getVelocity()` 方法

**`getVelocity()`** 方法返回一根手指现在的速度，单位是 dp/秒。

## 语法

```
getVelocity()
getVelocity({ pointerId, maxVelocity })
```

### 参数

**`options.pointerId`**

可选，读哪一根手指，是它在 [`pointers`](../motion-event/pointers.md) 里的 `id`，0 到 31 的整数。按 `Number()` 转换后去掉小数部分：`'0'` 得到 `0`。不传时读系统当前跟踪的那根手指；只有一根手指时就是那一根。有多根手指时，传要读的那根的 `id`。

**`options.maxVelocity`**

可选，速度的上限，dp/秒，0 或更大。算出来超过它的，按它算。不传就不限制。

整个 options 传 `null` 或不传，都等于空对象。

### 返回值

冻结的对象 `{ x, y }`，单位是 dp/秒：`x` 往右是正，`y` 往下是正。每次调用返回一个新的对象。

这根手指没有数据时返回 `null`：还没交过任何事件、调过 [`clear()`](clear.md)，或者交过的事件里没有这个 `pointerId` 的手指。

### 异常

**`TypeError`**

- options 不是对象，比如传数：`getVelocity: parameter is not of type 'object', got 5`。
- `pointerId` 转不成有限的数：`getVelocity: pointerId: expected a finite number, got "abc"`。
- `maxVelocity` 转不成有限的数：`getVelocity: maxVelocity: expected a finite number, got "abc"`。

**`RangeError`**

- `pointerId` 不在 0 到 31 之间：`getVelocity: pointerId must be between 0 and 31, got 32`。
- `maxVelocity` 是负数：`getVelocity: maxVelocity must not be negative, got -1`。

## 说明

- 速度是按记下的事件现算的，交了新的事件之后再读，得到新的值。
- 交了 `touchend` 之后读，是松手那一刻的速度。
- `maxVelocity` 限的是每个方向的大小。往右每秒 1000 dp、`maxVelocity` 是 500 时，`x` 读到 500。往负方向超过时读到 `-maxVelocity`。
- 松手后要做惯性滑动时，可以把 `maxVelocity` 设成 [`maximumFlingVelocity`](../view-configuration/maximumflingvelocity.md)，和系统的快速滑动用同一个上限。

## 示例

```js
const tracker = new VelocityTracker();
const t0 = Math.floor(performance.now());
tracker.addMovement(new MotionEvent('touchstart', {
  pointers: [{ id: 0, x: 100, y: 300 }], actionIndex: 0, downTime: t0, eventTime: t0,
}));
for (let i = 1; i <= 5; i++) {
  tracker.addMovement(new MotionEvent('touchmove', {
    pointers: [{ id: 0, x: 100 + i * 10, y: 300 }], downTime: t0, eventTime: t0 + i * 10,
  }));
}
const v = tracker.getVelocity();
const capped = tracker.getVelocity({ maxVelocity: 500 });
const other = tracker.getVelocity({ pointerId: 7 });
if (v !== null && capped !== null) console.log(Math.round(v.x), capped.x, other);
```

**结果**：控制台输出 `1000 500 null`：每 10 毫秒往右 10 dp 是每秒 1000 dp；限到 500；编号 7 的手指没有数据。

## 对应的 Android API

`VelocityTracker.computeCurrentVelocity(1000, maxVelocity)` 之后读 `getXVelocity(pointerId)`、`getYVelocity(pointerId)`。这里一次调用返回两个方向，单位是 dp/秒；Java 对没有数据的手指返回 `0`，这里返回 `null`。

## 参见

- [`addMovement()`](addmovement.md)
- [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)：识别器认出快速滑动时带的速度
- [单位](../units.md#速度dp-每秒)
