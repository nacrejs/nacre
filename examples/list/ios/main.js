/// <reference types="@nacrejs/types" />
// Lists on iOS: UICollectionView reusing header/row cells via DiffableDataSource and Snapshots.

const { products, groups } = buildCatalog();

application.addEventListener('sceneconnect', (e) => {
  // 1. Configure list layout and register two reusable cell kinds
  const config = new UICollectionLayoutListConfiguration('insetGrouped');
  config.headerMode = 'firstItemInSection';
  const list = new UICollectionView(UICollectionViewCompositionalLayout.layoutWithListConfiguration(config));
  list.registerClass(UICollectionViewListCell, { forCellWithReuseIdentifier: 'header' });
  list.registerClass(UICollectionViewListCell, { forCellWithReuseIdentifier: 'row' });

  const status = layoutPage(e.scene, list);

  // 2. Provide cells on demand: cells leave the screen and come back for new items
  /** @type {WeakMap<UICollectionViewCell, number>} */
  const cellNumbers = new WeakMap();
  let created = 0;

  const source = new UICollectionViewDiffableDataSource(list, {
    cellProvider(collectionView, indexPath, id) {
      const key = String(id);
      const isHeader = key.startsWith('header-');
      const cell = collectionView.dequeueReusableCellWithReuseIdentifier(
        isHeader ? 'header' : 'row', { forIndexPath: indexPath });

      let number = cellNumbers.get(cell);
      if (number === undefined) {
        number = ++created;
        cellNumbers.set(cell, number);
        status.text = `${created} cells created to show ${products.size} items`;
      }

      // Reset all cell fields because reused cells still hold their previous item
      const content = cell.defaultContentConfiguration();
      if (isHeader) {
        content.text = 'Group ' + key.slice('header-'.length);
      } else {
        const product = products.get(key);
        content.text = product === undefined ? key : product.title;
        content.secondaryText = 'Shown by cell #' + number;
        content.image = UIImage.systemImageNamed('circle.fill');
        cell.tintColor = product === undefined ? null : product.color;
      }
      cell.contentConfiguration = content;
      return cell;
    },
  });

  // 3. Handle taps by turning the tapped IndexPath back into an identifier
  list.addEventListener('itemselect', (event) => {
    const id = source.itemIdentifierForIndexPath(event.indexPath);
    list.deselectItemAtIndexPath(event.indexPath, { animated: true });
    const product = id === null ? undefined : products.get(String(id));
    if (product !== undefined) console.log('tapped ' + product.title);
  });

  // 4. Populate the list by applying a snapshot of section & item identifiers
  const snapshot = new NSDiffableDataSourceSnapshot();
  for (const [group, ids] of groups) {
    snapshot.appendSectionsWithIdentifiers([group]);
    snapshot.appendItemsWithIdentifiers(ids, { intoSectionWithIdentifier: group });
  }
  source.applySnapshot(snapshot, { animatingDifferences: false }).then(() => {
    console.log('list example ready');
  });
});

// ---- Sample data & page layout ----
function buildCatalog() {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const colors = [
    UIColor.systemRedColor, UIColor.systemOrangeColor, UIColor.systemYellowColor, UIColor.systemGreenColor,
    UIColor.systemMintColor, UIColor.systemTealColor, UIColor.systemCyanColor, UIColor.systemBlueColor,
    UIColor.systemIndigoColor, UIColor.systemPurpleColor,
  ];

  /** @type {Map<string, { title: string, color: UIColor }>} */
  const products = new Map();
  /** @type {Map<string, string[]>} */
  const groups = new Map();
  for (const group of names) {
    const ids = ['header-' + group];
    for (let i = 0; i < 20; i++) {
      const n = products.size + 1;
      products.set('item-' + n, { title: 'Item ' + n, color: colors[n % colors.length] });
      ids.push('item-' + n);
    }
    groups.set(group, ids);
  }
  return { products, groups };
}

/** @param {UIWindowScene} scene @param {UICollectionView} list */
function layoutPage(scene, list) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemGroupedBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const title = new UILabel();
  title.text = 'Products';
  title.font = UIFont.boldSystemFontOfSize(28);
  const status = new UILabel();
  status.font = UIFont.systemFontOfSize(15);
  status.textColor = UIColor.secondaryLabelColor;

  for (const view of [title, status, list]) {
    view.translatesAutoresizingMaskIntoConstraints = false;
    page.view.addSubview(view);
  }
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    title.topAnchor.constraintEqualToAnchor(safe.topAnchor, { constant: 8 }),
    title.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 20 }),
    status.topAnchor.constraintEqualToAnchor(title.bottomAnchor, { constant: 2 }),
    status.leadingAnchor.constraintEqualToAnchor(title.leadingAnchor),
    list.topAnchor.constraintEqualToAnchor(status.bottomAnchor, { constant: 4 }),
    list.leadingAnchor.constraintEqualToAnchor(page.view.leadingAnchor),
    list.trailingAnchor.constraintEqualToAnchor(page.view.trailingAnchor),
    list.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
  ]);
  return status;
}
