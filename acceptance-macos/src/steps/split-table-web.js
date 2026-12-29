import { assert, caught, caughtAsync } from '../support.js';

export async function stepSplitTableWeb() {
  console.log('--- NSSplitView, NSTableView, NSOutlineView, WKWebView ---');

  /** @param {number} ms */
  const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const win = new NSWindow(
    new CGRect(60, 60, 640, 480),
    { styleMask: ['titled', 'closable', 'resizable'], backing: 'buffered', defer: false }
  );
  const root = new NSView(new CGRect(0, 0, 640, 480));
  win.contentView = root;
  win.orderFront(null);

  // ---- NSSplitView ----
  const split = new NSSplitView(new CGRect(0, 0, 300, 200));
  assert('split instanceof NSSplitView', split instanceof NSSplitView, true);
  assert('split instanceof NSView', split instanceof NSView, true);
  split.isVertical = true;
  split.dividerStyle = 'thin';
  split.autosaveName = 'MainSplit';
  split.arrangesAllSubviews = true;
  assert('split.isVertical', split.isVertical, true);
  assert('split.dividerStyle', split.dividerStyle, 'thin');
  assert('split.autosaveName', split.autosaveName, 'MainSplit');
  assert('split.arrangesAllSubviews', split.arrangesAllSubviews, true);
  assert('split.dividerColor instanceof NSColor', split.dividerColor instanceof NSColor, true);
  assert('split.dividerThickness > 0', split.dividerThickness > 0, true);

  const leftPane = new NSView(new CGRect(0, 0, 100, 200));
  const midPane = new NSView(new CGRect(0, 0, 100, 200));
  const rightPane = new NSView(new CGRect(0, 0, 100, 200));
  split.addArrangedSubview(leftPane);
  split.addArrangedSubview(rightPane);
  split.insertArrangedSubview(midPane, { atIndex: 1 });
  assert('split.arrangedSubviews.length === 3', split.arrangedSubviews.length, 3);
  assert('split.arrangedSubviews[1] === midPane', split.arrangedSubviews[1], midPane);
  split.removeArrangedSubview(midPane);
  assert('split.arrangedSubviews.length after remove', split.arrangedSubviews.length, 2);
  split.setHoldingPriority(260, { forSubviewAtIndex: 0 });
  assert('split.holdingPriorityForSubviewAtIndex(0)', split.holdingPriorityForSubviewAtIndex(0), 260);
  let willResize = 0;
  let didResize = 0;
  split.addEventListener('willresizesubviews', () => { willResize++; });
  split.addEventListener('didresizesubviews', () => { didResize++; });
  root.addSubview(split);
  split.adjustSubviews();
  split.frame = new CGRect(0, 0, 320, 220);
  split.setPosition(120, { ofDividerAtIndex: 0 });
  await waitMs(40);
  assert('split.minPossiblePositionOfDividerAtIndex(0) <= max',
         split.minPossiblePositionOfDividerAtIndex(0) <= split.maxPossiblePositionOfDividerAtIndex(0), true);
  assert('split.isSubviewCollapsed(leftPane) is boolean', typeof split.isSubviewCollapsed(leftPane), 'boolean');
  assert('split resize events fired', willResize >= 1 && didResize >= 1, true);
  split.removeFromSuperview();

  // ---- NSTableColumn & NSTableRowView & NSTableView ----
  assert('new NSTableColumn throws missing id', caught(() => new (/** @type {any} */ (NSTableColumn))()) instanceof TypeError, true);
  const col1 = new NSTableColumn('name');
  col1.title = 'Name';
  col1.width = 160;
  col1.minWidth = 80;
  col1.maxWidth = 320;
  col1.isEditable = true;
  col1.isHidden = false;
  col1.headerToolTip = 'Item name';
  col1.resizingMask = ['userResizingMask'];
  assert('col1 instanceof NSTableColumn', col1 instanceof NSTableColumn, true);
  assert('col1.identifier', col1.identifier, 'name');
  assert('col1.title', col1.title, 'Name');
  assert('col1.width', col1.width, 160);
  assert('col1.minWidth', col1.minWidth, 80);
  assert('col1.maxWidth', col1.maxWidth, 320);
  assert('col1.isEditable', col1.isEditable, true);
  assert('col1.headerToolTip', col1.headerToolTip, 'Item name');
  col1.sizeToFit();
  assert('col1.sizeToFit fits width <= 160', col1.width > 0 && col1.width <= 160, true);
  col1.minWidth = 80;
  col1.width = 160;

  const col2 = new NSTableColumn('value');
  col2.title = 'Value';
  col2.width = 100;

  const rowView = new NSTableRowView(new CGRect(0, 0, 200, 32));
  assert('rowView instanceof NSTableRowView', rowView instanceof NSTableRowView, true);
  assert('rowView instanceof NSView', rowView instanceof NSView, true);
  rowView.isEmphasized = true;
  rowView.isGroupRowStyle = false;
  rowView.isSelected = true;
  rowView.backgroundColor = NSColor.controlBackgroundColor;
  assert('rowView.isEmphasized', rowView.isEmphasized, true);
  assert('rowView.isSelected', rowView.isSelected, true);

  const tableScroll = new NSScrollView(new CGRect(0, 0, 300, 220));
  const table = new NSTableView(new CGRect(0, 0, 300, 220));
  assert('table instanceof NSTableView', table instanceof NSTableView, true);
  assert('table instanceof NSControl', table instanceof NSControl, true);
  table.rowHeight = 28;
  table.intercellSpacing = new CGSize(4, 2);
  table.usesAlternatingRowBackgroundColors = true;
  table.backgroundColor = NSColor.controlBackgroundColor;
  table.gridColor = NSColor.systemGrayColor;
  table.gridStyleMask = ['solidHorizontalGridLineMask'];
  table.columnAutoresizingStyle = 'uniformColumnAutoresizingStyle';
  table.rowSizeStyle = 'custom';
  table.style = 'plain';
  table.allowsMultipleSelection = false;
  table.allowsEmptySelection = true;
  table.allowsColumnSelection = false;
  table.allowsColumnReordering = true;
  table.allowsColumnResizing = true;
  assert('table.rowHeight', table.rowHeight, 28);
  assert('table.usesAlternatingRowBackgroundColors', table.usesAlternatingRowBackgroundColors, true);
  assert('table.style', table.style, 'plain');

  table.addTableColumn(col1);
  table.addTableColumn(col2);
  assert('table.numberOfColumns === 2', table.numberOfColumns, 2);
  assert('table.tableColumnWithIdentifier(name) === col1', table.tableColumnWithIdentifier('name'), col1);
  assert('col1.tableView === table', col1.tableView, table);
  table.moveColumn(0, { toColumn: 1 });
  assert('table.tableColumns[1] === col1 after moveColumn', table.tableColumns[1], col1);
  table.moveColumn(1, { toColumn: 0 });
  const tempCol = new NSTableColumn('tmp');
  table.addTableColumn(tempCol);
  table.removeTableColumn(tempCol);
  assert('table.numberOfColumns back to 2', table.numberOfColumns, 2);

  let builtCells = 0;
  let selectionChanges = 0;
  table.addEventListener('selectionchange', () => { selectionChanges++; });
  table.setDataSource({
    numberOfRows: () => 3,
    heightOfRow: (_tv, row) => (row === 1 ? 36 : 28),
    isGroupRow: (_tv, row) => row === 0,
    shouldSelectRow: (_tv, row) => row !== 2,
    viewForColumn: (tv, col, row) => {
      builtCells++;
      const colId = col ? col.identifier : 'cell';
      const colW = col ? col.width : 120;
      let tf = /** @type {NSTextField | null} */ (tv.makeViewWithIdentifier(colId));
      if (!tf) {
        tf = new NSTextField();
        tf.frame = new CGRect(0, 0, colW, 24);
        tf.identifier = colId;
        tf.isEditable = false;
        tf.isBordered = false;
        tf.drawsBackground = false;
      }
      tf.stringValue = `${colId}:${row}`;
      return tf;
    },
  });

  tableScroll.documentView = table;
  root.addSubview(tableScroll);
  table.reloadData();
  tableScroll.layoutSubtreeIfNeeded();
  table.selectRowIndexes([1], { byExtendingSelection: false });
  await waitMs(40);
  assert('table.numberOfRows === 3', table.numberOfRows, 3);
  assert('table.rectOfRow(1).height === 38 (36 + spacing)', table.rectOfRow(1).height, 38);
  assert('table viewForColumn built cells', builtCells > 0, true);
  assert('table.selectedRow === 1', table.selectedRow, 1);
  assert('table.selectedRows[0] === 1', table.selectedRows[0], 1);
  assert('table.isRowSelected(1)', table.isRowSelected(1), true);
  assert('table selectionchange fired', selectionChanges >= 1, true);
  table.deselectAll();
  assert('table.selectedRow after deselectAll', table.selectedRow, -1);
  table.scrollRowToVisible(2);
  table.noteHeightOfRowsWithIndexesChanged([1]);
  table.noteNumberOfRowsChanged();
  table.sizeLastColumnToFit();
  assert('setDataSource invalid throws TypeError', caught(() => table.setDataSource(/** @type {any} */ ({}))) instanceof TypeError, true);
  assert('table keeps existing numberOfRows after invalid setDataSource', table.numberOfRows, 3);
  const builtBefore = builtCells;
  table.reloadData();
  tableScroll.layoutSubtreeIfNeeded();
  assert('table existing dataSource still renders after failed swap', builtCells > builtBefore && table.numberOfRows === 3, true);

  // ---- NSOutlineView ----
  const leaf1 = { label: 'Leaf 1' };
  const leaf2 = { label: 'Leaf 2' };
  const folderA = { label: 'Folder A', children: [leaf1, leaf2] };
  const leaf3 = { label: 'Leaf 3' };
  const treeRoots = [folderA, leaf3];

  const outlineScroll = new NSScrollView(new CGRect(310, 0, 300, 220));
  const outline = new NSOutlineView(new CGRect(0, 0, 300, 220));
  assert('outline instanceof NSOutlineView', outline instanceof NSOutlineView, true);
  assert('outline instanceof NSTableView', outline instanceof NSTableView, true);
  const treeCol = new NSTableColumn('tree');
  treeCol.title = 'Tree';
  treeCol.width = 240;
  outline.addTableColumn(treeCol);
  outline.outlineTableColumn = treeCol;
  outline.indentationPerLevel = 16;
  outline.autoresizesOutlineColumn = true;
  assert('outline.outlineTableColumn === treeCol', outline.outlineTableColumn, treeCol);
  assert('outline.indentationPerLevel', outline.indentationPerLevel, 16);

  let willExpand = 0;
  let didExpand = 0;
  let willCollapse = 0;
  let didCollapse = 0;
  outline.addEventListener('itemwillexpand', () => { willExpand++; });
  outline.addEventListener('itemdidexpand', () => { didExpand++; });
  outline.addEventListener('itemwillcollapse', () => { willCollapse++; });
  outline.addEventListener('itemdidcollapse', () => { didCollapse++; });

  outline.setOutlineDataSource({
    numberOfChildrenOfItem: (_ov, item) => (item === null ? treeRoots.length : item.children ? item.children.length : 0),
    childOfItem: (_ov, index, item) => (item === null ? treeRoots[index] : item.children[index]),
    isItemExpandable: (_ov, item) => Array.isArray(item?.children) && item.children.length > 0,
    viewForColumn: (ov, col, item) => {
      const colId = col ? col.identifier : 'cell';
      const colW = col ? col.width : 200;
      let tf = /** @type {NSTextField | null} */ (ov.makeViewWithIdentifier(colId));
      if (!tf) {
        tf = new NSTextField();
        tf.frame = new CGRect(0, 0, colW, 22);
        tf.identifier = colId;
        tf.isEditable = false;
        tf.isBordered = false;
        tf.drawsBackground = false;
      }
      tf.stringValue = item.label;
      return tf;
    },
  });

  outlineScroll.documentView = outline;
  root.addSubview(outlineScroll);
  outline.reloadData();
  outlineScroll.layoutSubtreeIfNeeded();
  assert('outline initial numberOfRows === 2', outline.numberOfRows, 2);
  assert('outline.isItemExpanded(folderA) initially false', outline.isItemExpanded(folderA), false);

  outline.expandItem(folderA);
  await waitMs(40);
  assert('outline.isItemExpanded(folderA) after expand', outline.isItemExpanded(folderA), true);
  assert('outline numberOfRows after expand === 4', outline.numberOfRows, 4);
  assert('outline.itemAtRow(1) === leaf1', outline.itemAtRow(1), leaf1);
  assert('outline.rowForItem(leaf2) === 2', outline.rowForItem(leaf2), 2);
  assert('outline.levelForItem(leaf1) === 1', outline.levelForItem(leaf1), 1);
  assert('outline.parentForItem(leaf1) === folderA', outline.parentForItem(leaf1), folderA);
  assert('outline.childIndexForItem(leaf2) === 1', outline.childIndexForItem(leaf2), 1);
  assert('outline expand events fired', willExpand >= 1 && didExpand >= 1, true);

  assert('setOutlineDataSource invalid throws TypeError', caught(() => outline.setOutlineDataSource(/** @type {any} */ ({}))) instanceof TypeError, true);
  assert('outline keeps rows after invalid swap', outline.numberOfRows, 4);
  assert('outline keeps itemAtRow after invalid swap', outline.itemAtRow(1), leaf1);
  assert('outline keeps rowForItem after invalid swap', outline.rowForItem(leaf2), 2);
  assert('outline keeps parentForItem after invalid swap', outline.parentForItem(leaf1), folderA);
  assert('outline keeps isItemExpanded after invalid swap', outline.isItemExpanded(folderA), true);

  outline.collapseItem(folderA);
  await waitMs(40);
  assert('outline.isItemExpanded(folderA) after collapse', outline.isItemExpanded(folderA), false);
  assert('outline numberOfRows after collapse === 2', outline.numberOfRows, 2);
  assert('outline collapse events fired', willCollapse >= 1 && didCollapse >= 1, true);

  // ---- Pure-native WKWebView & WebKit ----
  assert('new WKWebsiteDataStore() throws TypeError', caught(() => new (/** @type {any} */ (WKWebsiteDataStore))()) instanceof TypeError, true);
  assert('new WKHTTPCookieStore() throws TypeError', caught(() => new (/** @type {any} */ (WKHTTPCookieStore))()) instanceof TypeError, true);
  assert('WKUserScript invalid injectionTime throws', caught(() => new WKUserScript('1', { injectionTime: /** @type {any} */ ('bad'), forMainFrameOnly: true })) instanceof TypeError, true);

  const userScript = new WKUserScript('window.__nacreInjected = 7;', {
    injectionTime: 'atDocumentStart',
    forMainFrameOnly: true,
  });
  assert('userScript instanceof WKUserScript', userScript instanceof WKUserScript, true);
  assert('userScript.injectionTime', userScript.injectionTime, 'atDocumentStart');
  assert('userScript.isForMainFrameOnly', userScript.isForMainFrameOnly, true);

  const ucc = new WKUserContentController();
  ucc.addUserScript(userScript);
  assert('ucc.userScripts.length === 1', ucc.userScripts.length, 1);

  const store = WKWebsiteDataStore.nonPersistentDataStore();
  assert('store instanceof WKWebsiteDataStore', store instanceof WKWebsiteDataStore, true);
  assert('store.isPersistent === false', store.isPersistent, false);
  assert('WKWebsiteDataStore.allWebsiteDataTypes() non-empty', WKWebsiteDataStore.allWebsiteDataTypes().length > 0, true);
  const idStore = WKWebsiteDataStore.dataStoreForIdentifier('11111111-2222-3333-4444-555555555555');
  assert('dataStoreForIdentifier.identifier non-null', idStore.identifier !== null, true);

  const cookieStore = store.httpCookieStore;
  assert('cookieStore instanceof WKHTTPCookieStore', cookieStore instanceof WKHTTPCookieStore, true);
  let cookieChanges = 0;
  cookieStore.addEventListener('change', () => { cookieChanges++; });
  const cookie = new NSHTTPCookie({
    name: 'nacre_sid',
    value: 'mac42',
    domain: 'example.com',
    path: '/',
    secure: true,
    sameSitePolicy: 'lax',
    expiresDate: new Date(Date.now() + 3600_000),
  });
  assert('cookie instanceof NSHTTPCookie', cookie instanceof NSHTTPCookie, true);
  assert('cookie.isSecure === true', cookie.isSecure, true);
  assert('cookie.sameSitePolicy === lax', cookie.sameSitePolicy, 'lax');
  await cookieStore.setCookie(cookie);
  const allCookies = await cookieStore.getAllCookies();
  assert('cookieStore.getAllCookies includes cookie', allCookies.some((c) => c instanceof NSHTTPCookie && c.name === 'nacre_sid'), true);
  await cookieStore.deleteCookie(cookie);
  await waitMs(40);
  assert('cookieStore change event fired', cookieChanges >= 1, true);
  await store.removeDataOfTypes(['WKWebsiteDataTypeCookies'], { modifiedSince: new Date(0) });

  const cfg = new WKWebViewConfiguration();
  cfg.userContentController = ucc;
  cfg.websiteDataStore = store;
  if (cfg.defaultWebpagePreferences) {
    cfg.defaultWebpagePreferences.allowsContentJavaScript = true;
    assert('cfg.defaultWebpagePreferences.allowsContentJavaScript', cfg.defaultWebpagePreferences.allowsContentJavaScript, true);
  }
  cfg.applicationNameForUserAgent = 'NacreMac/1.0';

  const webView = new WKWebView(cfg);
  webView.frame = new CGRect(0, 230, 620, 230);
  webView.allowsMagnification = true;
  webView.magnification = 1.25;
  webView.pageZoom = 1.1;
  webView.allowsBackForwardNavigationGestures = true;
  webView.customUserAgent = 'NacreAgent/1';
  if ('isInspectable' in webView) {
    webView.isInspectable = true;
    assert('webView.isInspectable', webView.isInspectable, true);
  }
  assert('webView instanceof WKWebView', webView instanceof WKWebView, true);
  assert('webView instanceof NSView', webView instanceof NSView, true);
  assert('webView.allowsMagnification', webView.allowsMagnification, true);
  assert('webView.magnification', webView.magnification, 1.25);
  assert('webView.pageZoom', webView.pageZoom, 1.1);
  assert('webView.customUserAgent', webView.customUserAgent, 'NacreAgent/1');
  root.addSubview(webView);

  /** @type {Array<{ name: string, body: unknown, isMainFrame: boolean, sameWebView: boolean }>} */
  const scriptMsgs = [];
  ucc.addEventListener('scriptmessage', (ev) => {
    scriptMsgs.push({
      name: ev.name,
      body: ev.body,
      isMainFrame: ev.isMainFrame,
      sameWebView: ev.webView === webView,
    });
  });
  ucc.addScriptMessageHandler('bridge');

  let starts = 0;
  let commits = 0;
  let commitStatus = -999;
  let finishes = 0;
  let titleChanges = 0;
  webView.addEventListener('start', () => { starts++; });
  webView.addEventListener('commit', (ev) => { commits++; commitStatus = ev.statusCode; });
  webView.addEventListener('titlechange', () => { titleChanges++; });

  await new Promise((resolve) => {
    webView.addEventListener('finish', () => {
      finishes++;
      resolve(undefined);
    });
    webView.loadHTMLString(
      '<!doctype html><html><head><title>NacreMacWeb</title></head><body><script>window.webkit.messageHandlers.bridge.postMessage({ n: 9, ok: true });</script></body></html>',
      { baseURL: 'https://example.com/' }
    );
    setTimeout(() => resolve(undefined), 3000);
  });
  await waitMs(50);

  assert('WKWebView start event fired', starts >= 1, true);
  assert('WKWebView commit event fired', commits >= 1 && typeof commitStatus === 'number', true);
  assert('WKWebView finish event fired', finishes >= 1, true);
  assert('WKWebView titlechange event fired', titleChanges >= 1, true);
  assert('WKWebView.title === NacreMacWeb', webView.title, 'NacreMacWeb');
  assert('WKWebView.URL === https://example.com/', webView.URL, 'https://example.com/');
  assert('scriptmessage received with webView === webView',
         scriptMsgs.some((m) => m.name === 'bridge' && m.sameWebView && m.isMainFrame && /** @type {any} */ (m.body)?.n === 9), true);

  const evalSum = await webView.evaluateJavaScript('window.__nacreInjected + 35');
  assert('evaluateJavaScript returns injected + 35 = 42', evalSum, 42);
  const evalErr = await caughtAsync(() => webView.evaluateJavaScript('(() => { throw new Error("boom"); })()'));
  assert('evaluateJavaScript exception rejects', evalErr instanceof Error, true);

  let preventedNav = 0;
  /** @param {WKNavigationActionEvent} ev */
  const blockNav = (ev) => {
    preventedNav++;
    ev.preventDefault();
  };
  webView.addEventListener('beforenavigate', blockNav);
  webView.loadHTMLString('<html><head><title>Blocked</title></head><body></body></html>');
  await waitMs(150);
  webView.removeEventListener('beforenavigate', blockNav);
  assert('beforenavigate preventDefault cancels navigation', preventedNav >= 1 && webView.title === 'NacreMacWeb', true);

  ucc.removeScriptMessageHandlerForName('bridge');
  ucc.removeAllScriptMessageHandlers();
  ucc.removeAllUserScripts();
  assert('ucc.userScripts cleared', ucc.userScripts.length, 0);

  win.close();
}
