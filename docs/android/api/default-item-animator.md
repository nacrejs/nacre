---
type: reference
native: androidx.recyclerview.widget.DefaultItemAnimator
status: partial
---

# `DefaultItemAnimator`

**`DefaultItemAnimator`** 表示列表里的项增加、删除、挪动、换种类时播放的动画，和这几种动画各自的时长。把它写进 [`RecyclerView`](recycler-view.md) 的 [`itemAnimator`](recycler-view/itemanimator.md)，列表就按它播放动画。

每个列表一开始就有一个自己的 `DefaultItemAnimator`，读 `list.itemAnimator` 就能拿到并改它的时长。写 [`items`](recycler-view/items.md) 改了列表的内容时，系统按 id 比出增删和挪动，用它播放：

| 变化 | 动画 | 时长 |
| --- | --- | --- |
| 新加的项 | 淡入 | [`addDuration`](default-item-animator/addduration.md) |
| 删掉的项 | 淡出 | [`removeDuration`](default-item-animator/removeduration.md) |
| 位置变了的项 | 从原来的位置挪到新位置 | [`moveDuration`](default-item-animator/moveduration.md) |
| id 没变、`viewType` 变了的项 | 旧格子和新格子交叉淡入淡出 | [`changeDuration`](default-item-animator/changeduration.md) |

[`rebindItems()`](recycler-view/rebinditems.md) 在原来的格子上重新填，不播放动画。

它不是视图，属性是普通的 JS 状态，随时能读能写，读回的就是写进去的值。一个 `DefaultItemAnimator` 可以同时给几个列表用；改了它的属性，用着它的、放在页面上的列表马上按新的值播放。它不派发事件。

**继承关系**：没有父类。

## 构造函数

[`DefaultItemAnimator()`](default-item-animator/constructor.md)

创建一个动画，时长都是默认值。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`addDuration`](default-item-animator/addduration.md) | 新加的项淡入用多久，毫秒 |
| [`removeDuration`](default-item-animator/removeduration.md) | 删掉的项淡出用多久，毫秒 |
| [`moveDuration`](default-item-animator/moveduration.md) | 项挪到新位置用多久，毫秒 |
| [`changeDuration`](default-item-animator/changeduration.md) | 换种类的项交叉淡入淡出用多久，毫秒 |
| [`supportsChangeAnimations`](default-item-animator/supportschangeanimations.md) | 换种类的项要不要交叉淡入淡出 |

## 示例

### 放慢列表自己的动画

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.addDuration = 600;
  animator.removeDuration = 600;
  animator.moveDuration = 1250;
  animator.changeDuration = 1250;
}
```

**效果**：四个时长都放慢到默认的 5 倍。在 Pixel 6（Android 17）上，`items` 里新加一项时，它在一秒左右里慢慢淡入，下面的项用了一秒多才挪完一格。

### 几个列表用同一个动画

```js
const shared = new DefaultItemAnimator();
shared.moveDuration = 400;

const left = new RecyclerView();
const right = new RecyclerView();
left.itemAnimator = shared;
right.itemAnimator = shared;
console.log(left.itemAnimator === right.itemAnimator);
```

**结果**：控制台输出 `true`。之后改 `shared` 的时长，两个列表都按新的时长播放。

### 不要动画

```js
const list = new RecyclerView();
list.itemAnimator = null;
```

**效果**：`items` 变了时，项直接出现在新的位置上，不淡入淡出，也不挪动。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new DefaultItemAnimator()` | `new DefaultItemAnimator()` |
| `rv.setItemAnimator(animator)` / `rv.setItemAnimator(null)` | `rv.itemAnimator = animator` / `rv.itemAnimator = null` |
| `animator.setAddDuration(300)` / `getAddDuration()` | `animator.addDuration = 300` / `animator.addDuration` |
| `animator.setSupportsChangeAnimations(false)` | `animator.supportsChangeAnimations = false` |

同一个 `DefaultItemAnimator` 可以写进几个列表的 `itemAnimator`。

## 参见

- [`itemAnimator`](recycler-view/itemanimator.md)：把动画交给列表
- [`items`](recycler-view/items.md)：改内容，触发这些动画
- [做一个列表](../guides/lists.md)
