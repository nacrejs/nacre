---
type: reference
native: "android.view.View#setSelected"
---

# `View`：`isSelected` 属性

**`isSelected`** 属性表示视图是不是选中的那一个：一排标签里现在这一页的标签、分段选择里选了的那一段。读屏（TalkBack）念「已选中」。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`false`。
- **写父视图时子视图跟着变**，和 Android 一样：值变了时，它里面的每一个视图也写成同一个值，一层一层往下。值没变时（本来就是 `true` 又写 `true`）不往下传；之后才加进来的子视图不跟着变；子视图自己写的值，只在父视图的值再变时被换掉。
- 因为系统也会改它，视图在页面上时读的是系统里的值；拿下来时把系统里的值读回来存着，再放进页面时照这个值设。
- 状态变成选中时，系统派发一次「选中」的无障碍事件，读屏念「已选中」。
- 只改状态，不改样子：选中的标签画成什么样由 App 自己画。
- 列表的格子上，在 [`bindview`](../recycler-view/bindview-event.md) 里写。

### 写错时

不抛异常，也没有警告。不是布尔值的按真假值转换：`1` 得到 `true`，`0`、`''`、`null` 得到 `false`。

## 示例

```js
const tabs = new LinearLayout();
tabs.orientation = 'horizontal';
tabs.accessibilityRole = 'tablist';
/** @type {TextView[]} */
const items = [];
for (const name of ['账单', '统计', '设置']) {
  const tab = new TextView();
  tab.text = name;
  tab.accessibilityRoleDescription = '标签页';
  tab.isSelected = name === '账单';
  tab.addEventListener('click', () => {
    for (const other of items) other.isSelected = other === tab;
  });
  items.push(tab);
  tabs.addView(tab);
}
console.log(items.map((t) => t.isSelected).join(','));
```

**效果**：控制台输出 `true,false,false`。放进页面后，点「统计」，它变成选中的，另外两个不再是。读屏停在选中的标签上时念「已选中」。

```js
const row = new LinearLayout();
const label = new TextView();
row.addView(label);
row.isSelected = true;
console.log(label.isSelected);
```

**效果**：控制台输出 `true`：父视图选中了，里面的视图跟着选中。

## 对应的 Android API

`View.setSelected(boolean)`、`View.isSelected()`。`ViewGroup` 的 `setSelected()` 在值变了时调 `dispatchSetSelected()`，把同一个值写给每个子视图，这里一样。

## 参见

- [`accessibilityRoleDescription`](accessibilityroledescription.md)：读屏念的类型
- [`accessibilityCollectionItemInfo`](accessibilitycollectioniteminfo.md)：在列表里的位置
- [让读屏念对你的界面](../../guides/accessibility.md#选中的那一项)
