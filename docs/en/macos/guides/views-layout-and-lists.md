# Views, Layout, and Lists

Every visual element on macOS inherits from `NSView` and uses AppKit Auto Layout (`NSLayoutConstraint`), `NSStackView`, `NSScrollView`, `NSSplitView`, and native table/outline views.

## Coordinates and Backing Layers

- `NSView` defaults to a bottom-left origin (`isFlipped` is `false`).
- Set `view.wantsLayer = true` before accessing `view.layer` for rounded corners, borders, shadows, or `CAShapeLayer` / `CAGradientLayer` / `CATextLayer` sublayers.

## Stack, Scroll, and Split Views

Combine `NSStackView`, `NSSplitView`, and Auto Layout constraints to build classic desktop sidebar-detail layouts:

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

## Tables (`NSTableView`) and Trees (`NSOutlineView`)

Add `NSTableColumn` instances and configure a data source with `setDataSource` and cell reuse via `makeViewWithIdentifier`:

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

`NSOutlineView` extends `NSTableView` and uses `setOutlineDataSource` so JS objects can serve directly as tree items with `expandItem()`, `collapseItem()`, and expansion events. See `examples/list/macos`.
