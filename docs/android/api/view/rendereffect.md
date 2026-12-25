---
type: reference
native: "android.view.View#setRenderEffect"
---

# `View`：`renderEffect` 属性

**`renderEffect`** 属性是加在整个视图上的画面效果，现在能用的是模糊。视图连同它的子视图画好之后，再整体加上这个效果。

> **注意**：从 Android 12 起才有这个属性。Android 11 上视图没有 `renderEffect`，全局也没有 [`RenderEffect`](../render-effect.md)。用之前先判断 `typeof RenderEffect !== 'undefined'`。

## 值

一个 [`RenderEffect`](../render-effect.md)，或者 `null`。

- 可读：是。读回的是写进去的那个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，没有效果。
- 模糊的是这个视图自己画出来的内容，不是它后面的东西。
- 同一个 `RenderEffect` 可以同时用在几个视图上。
- 模糊的半径是 dp，视图放进页面之后按这个页面的密度换成像素；用户改了显示大小时会按新的密度重新换算。

### 写错时

不是 `RenderEffect` 也不是 `null` 时抛 `TypeError`，值不变，比如 `renderEffect: expected a RenderEffect, got Object`。`undefined` 得到 `null`。

## 示例

```js
const secret = new TextView();
secret.text = '余额 ¥ 12,345.00';
if (typeof RenderEffect !== 'undefined') {
  secret.renderEffect = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
  console.log(secret.renderEffect !== null);
}
```

**结果**：Android 12 起控制台输出 `true`，放进页面后余额模糊得看不清；Android 11 上什么都不输出，文字照常显示。

```js
const blurred = new TextView();
blurred.text = '点一下看清';
if (typeof RenderEffect !== 'undefined') {
  blurred.renderEffect = RenderEffect.createBlurEffect({ radiusX: 6, radiusY: 6 });
}
blurred.addEventListener('click', () => {
  blurred.renderEffect = null;
});
```

**效果**：点一下之后去掉模糊，文字变清楚。

## 对应的 Android API

`View.setRenderEffect(RenderEffect)`。Java 没有对应的 getter；这里读回写进去的对象。

## 参见

- [`RenderEffect`](../render-effect.md)：建一个模糊效果
- [设置背景、圆角、边框和阴影](../../guides/appearance.md#把视图模糊)
