---
type: reference
native: CADisplayLink.preferredFramesPerSecond
---

# `CADisplayLink`：`preferredFramesPerSecond` 属性

**`preferredFramesPerSecond`** 属性是希望每秒回调多少次（帧每秒）。这是旧属性，推荐使用 [`preferredFrameRateRange`](preferredframeraterange.md)。

## 值

整数，单位是帧每秒。

- 可读，可写。
- 默认值是 `0`，表示由系统按屏幕最大刷新率决定。
- 写入时按整数截断（如 `30.9` 写入后为 `30`），转不出有限的数时抛 `TypeError`。
- 默认值为 `0`、写入 `30` 并读回均已验证；设置之后实际每秒回调多少次，**未在模拟器验证**。

## 示例

```js
const link = new CADisplayLink();
link.preferredFramesPerSecond = 30;
console.log(link.preferredFramesPerSecond);
```

**结果**：控制台输出 `30`。

## 对应的 iOS API

`CADisplayLink.preferredFramesPerSecond`。

## 参见

- [`preferredFrameRateRange`](preferredframeraterange.md)：推荐用来指定期望帧率范围的属性
