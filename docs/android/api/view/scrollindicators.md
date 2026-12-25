---
type: reference
native: "android.view.View#setScrollIndicators"
---

# `View`：`scrollIndicators` 属性

**`scrollIndicators`** 属性列出视图的哪几条边要画滚动提示线：内容还能朝那一边滚时，那条边上画一条细线。

## 值

字符串的数组，每个元素是下面之一：

| 取值 | 哪条边 |
| --- | --- |
| `'top'` | 上边 |
| `'bottom'` | 下边 |
| `'left'` | 左边 |
| `'right'` | 右边 |
| `'start'` | 布局方向开头的那一边：从左往右排时是左边 |
| `'end'` | 布局方向结尾的那一边：从左往右排时是右边 |

- 可读：是。读出来的数组是冻结的，不能改；按写进去的顺序读回。
- 可写：是。视图自由时也能写。要改，写一个新数组。
- 默认值：`[]`：哪条边都不画。

### 写错时

- 数组里有一个名字不认识：整次写入不生效，值不变，控制台打一条警告：

  ```
  [Nacre] scrollIndicators has no value "sideways"; expected one of: top / bottom / left / right / start / end, ignored
  ```

- 不是数组：抛 `TypeError`，比如 `scrollIndicators: expected an array, got "top"`。

## 示例

```js
const scroller = new ScrollView();
scroller.scrollIndicators = ['top', 'bottom'];
console.log(scroller.scrollIndicators.join(','));
```

**结果**：控制台输出 `top,bottom`。`scroller` 放进页面后，上面还有内容时上边有一条细线，下面还有内容时下边有一条。

## 对应的 Android API

`View.setScrollIndicators(int)` 和 `getScrollIndicators()`。Java 的位掩码写成字符串的数组：`SCROLL_INDICATOR_TOP | SCROLL_INDICATOR_BOTTOM` 写成 `['top', 'bottom']`。

## 参见

- [`isVerticalFadingEdgeEnabled`](isverticalfadingedgeenabled.md)：另一种提示还有内容的办法
- [可以同时选多个的字符串数组](../enums.md#可以同时选多个的字符串数组)
