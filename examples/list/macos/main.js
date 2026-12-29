/// <reference types="@nacrejs/types/macos" />
// Tables and outlines on macOS: NSTableView (multi-column + reusable views) and NSOutlineView (tree).

application.terminatesAfterLastWindowClosed = true;

/** @param {NSTableView} tableView @param {string} id @param {string} text @param {number} width */
function makeCell(tableView, id, text, width) {
  let tf = /** @type {NSTextField | null} */ (tableView.makeViewWithIdentifier(id));
  if (!tf) {
    tf = new NSTextField();
    tf.frame = new CGRect(0, 0, width, 24);
    tf.identifier = id;
    tf.isEditable = false;
    tf.isBordered = false;
    tf.drawsBackground = false;
  }
  tf.stringValue = text;
  return tf;
}

application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 740, 440),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'NSTableView & NSOutlineView';
  const root = /** @type {NSView} */ (win.contentView);

  const status = new NSTextField();
  status.translatesAutoresizingMaskIntoConstraints = false;
  status.isEditable = false;
  status.isBordered = false;
  status.drawsBackground = false;
  status.textColor = NSColor.secondaryLabelColor;
  status.stringValue = 'Select a row in the table or expand folders in the outline.';

  const split = new NSSplitView();
  split.translatesAutoresizingMaskIntoConstraints = false;
  split.isVertical = true;
  split.dividerStyle = 'thin';

  // Left: NSOutlineView tree
  /** @typedef {{ name: string, children?: TreeNode[] }} TreeNode */
  /** @type {TreeNode[]} */
  const treeData = [
    { name: 'Sources', children: [{ name: 'AppDelegate.swift' }, { name: 'main.js' }] },
    { name: 'Assets', children: [{ name: 'icon.png' }, { name: 'photo.png' }] },
  ];
  const treeScroll = new NSScrollView();
  treeScroll.hasVerticalScroller = true;
  const outline = new NSOutlineView();
  const treeCol = new NSTableColumn('tree');
  treeCol.title = 'Files';
  treeCol.width = 210;
  outline.addTableColumn(treeCol);
  outline.outlineTableColumn = treeCol;
  outline.indentationPerLevel = 16;
  outline.rowHeight = 26;
  /** @type {NSOutlineViewDataSource<TreeNode>} */
  const outlineDataSource = {
    numberOfChildrenOfItem: (_ov, item) => (item ? (item.children ? item.children.length : 0) : treeData.length),
    childOfItem: (_ov, index, item) => (item ? /** @type {TreeNode[]} */ (item.children)[index] : treeData[index]),
    isItemExpandable: (_ov, item) => Array.isArray(item.children) && item.children.length > 0,
    viewForColumn: (ov, col, item) => makeCell(ov, col ? col.identifier : 'tree', item.name, col ? col.width : 200),
  };
  outline.setOutlineDataSource(outlineDataSource);
  outline.reloadData();
  outline.expandItem(treeData[0]);
  treeScroll.documentView = outline;

  // Right: NSTableView with 2 columns & 200 rows
  const tableRows = Array.from({ length: 200 }, (_, i) => ({
    name: `Row #${i + 1}`,
    kind: i % 3 === 0 ? 'Document' : i % 3 === 1 ? 'Image' : 'Archive',
  }));
  const tableScroll = new NSScrollView();
  tableScroll.hasVerticalScroller = true;
  const table = new NSTableView();
  const colName = new NSTableColumn('name');
  colName.title = 'Name';
  colName.width = 220;
  const colKind = new NSTableColumn('kind');
  colKind.title = 'Kind';
  colKind.width = 160;
  table.addTableColumn(colName);
  table.addTableColumn(colKind);
  table.usesAlternatingRowBackgroundColors = true;
  table.rowHeight = 26;
  table.setDataSource({
    numberOfRows: () => tableRows.length,
    viewForColumn: (tv, col, row) => {
      const key = col ? col.identifier : 'name';
      const entry = tableRows[row];
      return makeCell(tv, key, key === 'kind' ? entry.kind : entry.name, col ? col.width : 160);
    },
  });
  table.reloadData();
  table.addEventListener('selectionchange', () => {
    const idx = table.selectedRow;
    if (idx >= 0) {
      status.stringValue = `Selected table row ${idx + 1}: ${tableRows[idx].name} (${tableRows[idx].kind})`;
    }
  });
  tableScroll.documentView = table;

  split.addArrangedSubview(treeScroll);
  split.addArrangedSubview(tableScroll);
  root.addSubview(status);
  root.addSubview(split);

  NSLayoutConstraint.activateConstraints([
    status.topAnchor.constraintEqualToAnchor(root.topAnchor, { constant: 12 }),
    status.leadingAnchor.constraintEqualToAnchor(root.leadingAnchor, { constant: 16 }),
    status.trailingAnchor.constraintEqualToAnchor(root.trailingAnchor, { constant: -16 }),
    split.topAnchor.constraintEqualToAnchor(status.bottomAnchor, { constant: 10 }),
    split.leadingAnchor.constraintEqualToAnchor(root.leadingAnchor),
    split.trailingAnchor.constraintEqualToAnchor(root.trailingAnchor),
    split.bottomAnchor.constraintEqualToAnchor(root.bottomAnchor),
  ]);

  split.setPosition(240, { ofDividerAtIndex: 0 });
  win.center();
  win.makeKeyAndOrderFront(null);
  console.log('list example ready');
});
