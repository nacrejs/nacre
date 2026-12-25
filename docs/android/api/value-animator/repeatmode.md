---
type: reference
native: "android.animation.ValueAnimator#setRepeatMode"
---

# `ValueAnimator`：`repeatMode` 属性

**`repeatMode`** 属性表示动画重复时，下一遍从头播还是倒着播。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'restart'` | 每一遍都从第一个值播到最后一个值 |
| `'reverse'` | 每重复一遍换一次方向：第一遍正着播，第二遍倒着播，第三遍又正着播 |

- 可读：是。
- 可写：是。随时能写，animator 不需要放进页面。
- 默认值：`'restart'`。
- 只在 [`repeatCount`](repeatcount.md) 大于 0 时起作用。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，值不变：

```
[Nacre] repeatMode has no value "pingpong"; expected one of: restart / reverse, ignored
```

构造时 `options.repeatMode` 写错，抛 `TypeError`。

## 示例

```js
const breathe = new ValueAnimator({ values: [0.4, 1], duration: 800, repeatCount: Infinity });
breathe.repeatMode = 'reverse';
console.log(breathe.repeatMode);
```

**结果**：控制台输出 `reverse`。播放时值在 0.4 和 1 之间来回变。

## 对应的 Android API

`ValueAnimator.setRepeatMode(int)` 和 `getRepeatMode()`。`ValueAnimator.RESTART` 写成 `'restart'`，`ValueAnimator.REVERSE` 写成 `'reverse'`。

## 参见

- [`repeatCount`](repeatcount.md)
- [枚举](../enums.md)
