# 视图、布局与列表

macOS 上所有视觉节点都继承自 `NSView`，使用 AppKit Auto Layout（`NSLayoutConstraint`）、`NSStackView`、`NSScrollView`、`NSSplitView` 以及原生表/树视图构建界面。

## 坐标系与图层

- `NSView` 默认使用左下角原点（`isFlipped` 为 `false`）；
- 需要圆角、边框、阴影或子图层时，开启 `view.wantsLayer = true` 后读写 `view.layer`（`CALayer` / `CAShapeLayer` / `CAGradientLayer` / `CATextLayer`）。

## 布局与分栏

使用 `NSStackView`、`NSSplitView` 和 Auto Layout 约束可以快速搭出经典桌面布局（如左侧毛玻璃侧边栏 + 右侧滚动详情区）：

```js
const split = new NSSplitView();
split.isVertical = true;
split.dividerStyle = 'thin';

const sidebar = new NSVisualEffectView();
sidebar.material = 'sidebar';

const scroll = new NSScrollView();
scroll.hasVerticalScroller = true;

split.addArrangedSubview(sidebar);
split.addArrangedSubview(scroll);
win.contentView = split;
split.setPosition(200, { ofDividerAtIndex: 0 });
```

## 多列表格（`NSTableView`）与树形列表（`NSOutlineView`）

通过 `NSTableColumn` 声明列，并用 `setDataSource` 提供行数与复用单元格（`makeViewWithIdentifier`）：

```js
const table = new NSTableView();
const col = new NSTableColumn('name');
col.title = 'Name';
col.width = 240;
table.addTableColumn(col);

table.setDataSource({
  numberOfRows: () => rows.length,
  viewForColumn: (tv, c, row) => {
    const id = c ? c.identifier : 'name';
    let cell = /** @type {NSTextField | null} */ (tv.makeViewWithIdentifier(id));
    if (!cell) {
      cell = new NSTextField();
      cell.identifier = id;
      cell.isEditable = false;
      cell.isBordered = false;
      cell.drawsBackground = false;
    }
    cell.stringValue = rows[row];
    return cell;
  },
});
table.reloadData();
```

`NSOutlineView` 继承自 `NSTableView`，通过 `setOutlineDataSource` 支持直接把 JS 对象作为树节点，配合 `expandItem()`、`collapseItem()`、`itemwillexpand` 等事件即可实现文件树与折叠面板。详见示例 `examples/list/macos`。
