---
type: reference
native: "android.view.View#setImportantForAccessibility"
---

# `View`：`importantForAccessibility` 属性

**`importantForAccessibility`** 属性表示读屏（TalkBack）停不停在这个视图上。读屏按顺序在一个个**停留点**上停下、念出来；这个属性决定这个视图算不算一个停留点，以及它里面的视图还看不看得到。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'auto'` | 由系统决定：能点的、有文字的视图是停留点。另外，有名字的视图也是（见下面） |
| `'yes'` | 是停留点 |
| `'no'` | 不是停留点。它里面的子视图不受影响 |
| `'noHideDescendants'` | 读屏连它带它里面的所有视图一起跳过，看不到这一整块 |

- 可读：是。读回的永远是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：[`TextView`](../text-view.md)（连同它的子类 [`EditText`](../edit-text.md)）和 [`RecyclerView`](../recycler-view.md) 是 `'yes'`，别的视图是 `'auto'`。
- 是 `'auto'` 时，[`contentDescription`](contentdescription.md)、[`stateDescription`](statedescription.md)、[`accessibilityPaneTitle`](accessibilitypanetitle.md) 有一样不是空串，这个视图就是停留点，哪怕它不能点、没有文字（比如一个图标）；三样都清空之后，又由系统按能不能点、有没有文字决定。读回的还是 `'auto'`。
- 是 `'auto'` 时，写过 [`accessibilityRole`](accessibilityrole.md)、[`accessibilityChecked`](accessibilitychecked.md)、[`accessibilityActions`](accessibilityactions.md) 之一，或者加过 [`accessibilityaction`](accessibilityaction-event.md)、[`accessibilityfocus`](accessibilityfocus-event.md)、[`accessibilityblur`](accessibilityblur-event.md) 监听器的视图，也是停留点，之后一直是。
- 浮层盖在页面上时，给浮层后面的内容写 `'noHideDescendants'`，读屏就只在浮层里转；浮层关掉后改回 `'auto'`。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] importantForAccessibility has no value "hidden"; expected one of: auto / yes / no / noHideDescendants, ignored
```

## 示例

```js
const divider = new View();
divider.importantForAccessibility = 'no';
console.log(new TextView().importantForAccessibility, new LinearLayout().importantForAccessibility);
```

**结果**：控制台输出 `yes auto`。`divider` 是纯装饰的分隔线，读屏不在它上面停。

```js
const page = new LinearLayout();
const dialog = new LinearLayout();
dialog.accessibilityPaneTitle = '删除这张卡？';
page.importantForAccessibility = 'noHideDescendants';
const close = () => {
  page.importantForAccessibility = 'auto';
};
```

**效果**：浮层 `dialog` 显示时，读屏看不到 `page` 里的任何东西；浮层关掉时调 `close()`，`page` 里的内容又回到读屏里。

## 对应的 Android API

`View.setImportantForAccessibility(int)` 和 `getImportantForAccessibility()`。`View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS` 写成 `'noHideDescendants'`，其余同理。Java 设名字时会把 `AUTO` 顺手改成 `YES`、清掉名字时不改回来；这里读回的一直是 JS 写的值，名字清掉之后读屏也不再停在空视图上。

## 参见

- [`contentDescription`](contentdescription.md)：名字
- [`accessibilityPaneTitle`](accessibilitypanetitle.md)：浮层的标题
- [用视图拼弹窗和菜单](../../guides/overlays.md)
- [让读屏念对你的界面](../../guides/accessibility.md)
