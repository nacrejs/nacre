---
type: reference
native: "android.view.View#setVerticalScrollbarPosition"
---

# `View`：`verticalScrollbarPosition` 属性

**`verticalScrollbarPosition`** 属性决定纵向滚动条在视图的左边还是右边。

## 值

下面的字符串之一：

| 取值 | 含义 |
| --- | --- |
| `'default'` | 跟着视图的布局方向（从左往右排还是从右往左排）定 |
| `'left'` | 左边 |
| `'right'` | 右边 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'default'`。

### 写错时

不是上面的字符串：值不变，控制台打一条警告：

```
[Nacre] verticalScrollbarPosition has no value "middle"; expected one of: default / left / right, ignored
```

## 示例

```js
const scroller = new ScrollView();
scroller.verticalScrollbarPosition = 'left';
```

**效果**：`scroller` 放进页面、打开滚动条后，纵向滚动条在左边。

## 对应的 Android API

`View.setVerticalScrollbarPosition(int)` 和 `getVerticalScrollbarPosition()`。Java 的常量写成字符串：`SCROLLBAR_POSITION_DEFAULT` 是 `'default'`，`SCROLLBAR_POSITION_LEFT` 是 `'left'`，`SCROLLBAR_POSITION_RIGHT` 是 `'right'`。

## 参见

- [`isVerticalScrollBarEnabled`](isverticalscrollbarenabled.md)
- [枚举](../enums.md)
