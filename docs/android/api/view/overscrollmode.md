---
type: reference
native: "android.view.View#setOverScrollMode"
---

# `View`：`overScrollMode` 属性

**`overScrollMode`** 属性决定滚到头之后，用户继续拉时有没有到头的效果。

到头的效果：从 Android 12 起，内容跟着手指被拉长，松手后弹回；Android 11 上，到头的那一边亮起一片光。

## 值

下面的字符串之一：

| 取值 | 含义 |
| --- | --- |
| `'always'` | 总有到头的效果 |
| `'ifContentScrolls'` | 内容比视图长、真的能滚时才有 |
| `'never'` | 没有到头的效果 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'ifContentScrolls'`。

### 写错时

不是上面的字符串：值不变，控制台打一条警告：

```
[Nacre] overScrollMode has no value "sometimes"; expected one of: always / ifContentScrolls / never, ignored
```

## 示例

```js
const scroller = new ScrollView();
scroller.overScrollMode = 'never';
```

**效果**：`scroller` 放进页面后，滚到顶或底再继续拉，内容不被拉长。

## 对应的 Android API

`View.setOverScrollMode(int)` 和 `getOverScrollMode()`。Java 的常量写成字符串：`OVER_SCROLL_ALWAYS` 是 `'always'`，`OVER_SCROLL_IF_CONTENT_SCROLLS` 是 `'ifContentScrolls'`，`OVER_SCROLL_NEVER` 是 `'never'`。

## 参见

- [`ScrollView.topEdgeEffectColor`](../scroll-view/topedgeeffectcolor.md)：Android 11 上那片光的颜色
- [做一个能滚动的页面](../../guides/scrolling.md#去掉到头之后的效果)
- [枚举](../enums.md)
