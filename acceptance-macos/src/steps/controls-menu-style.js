import { assert, caught } from '../support.js';

export async function stepControlsMenuStyle() {
  console.log('--- NSColor, NSFont, NSButton, NSTextField, NSMenu, NSEvent ---');

  try {
    // NSColor & NSFont
    assert('NSColor.systemBlueColor is NSColor', NSColor.systemBlueColor instanceof NSColor, true);
    assert('NSColor.windowBackgroundColor is NSColor', NSColor.windowBackgroundColor instanceof NSColor, true);
    const c = NSColor.colorWithSRGBRed(0.25, { green: 0.5, blue: 0.75, alpha: 1.0 });
    assert('NSColor.colorWithSRGBRed', c instanceof NSColor, true);

    const sysFont = NSFont.systemFontOfSize(15);
    assert('NSFont.systemFontOfSize returns NSFont', sysFont instanceof NSFont, true);
    assert('sysFont.pointSize', sysFont.pointSize, 15);
    assert('NSFont.boldSystemFontOfSize', NSFont.boldSystemFontOfSize(14) instanceof NSFont, true);
    assert('NSFont.monospacedSystemFontOfSize', NSFont.monospacedSystemFontOfSize(13, { weight: 'regular' }) instanceof NSFont, true);
    assert('NSFont.fontWithName nonexistent returns null', NSFont.fontWithName('NoSuchFont_Nacre_12345', { size: 12 }), null);

    // NSButton & action event
    const btn = new NSButton();
    btn.title = 'Run Action';
    btn.bezelStyle = 'push';
    btn.isEnabled = true;
    assert('btn.title', btn.title, 'Run Action');
    assert('btn.bezelStyle', btn.bezelStyle, 'push');
    assert('btn.isEnabled', btn.isEnabled, true);

    let btnActions = 0;
    btn.addEventListener('action', () => { btnActions++; });
    btn.performClick(null);
    await new Promise((r) => setTimeout(r, 20));
    assert('NSButton performClick dispatches action event', btnActions, 1);

    // NSTextField
    const tf = new NSTextField();
    tf.stringValue = 'Hello Nacre';
    tf.placeholderString = 'Enter text';
    tf.isEditable = true;
    tf.isSelectable = true;
    tf.isBordered = true;
    tf.isBezeled = true;
    tf.drawsBackground = true;
    tf.textColor = NSColor.labelColor;
    tf.font = sysFont;
    tf.alignment = 'center';
    assert('tf.stringValue', tf.stringValue, 'Hello Nacre');
    assert('tf.placeholderString', tf.placeholderString, 'Enter text');
    assert('tf.isEditable', tf.isEditable, true);
    assert('tf.alignment', tf.alignment, 'center');
    assert('tf.font.pointSize', tf.font ? tf.font.pointSize : 0, 15);

    // NSMenu & NSMenuItem
    const rootMenu = new NSMenu('MainMenu');
    const appMenuItem = new NSMenuItem('App', '');
    const appSubmenu = new NSMenu('App');
    const item = new NSMenuItem('Run Test', 'r');
    item.keyEquivalentModifierMask = ['command'];
    item.isEnabled = true;
    assert('item.title', item.title, 'Run Test');
    assert('item.keyEquivalent', item.keyEquivalent, 'r');
    assert('item.keyEquivalentModifierMask[0]', item.keyEquivalentModifierMask[0], 'command');

    let menuActions = 0;
    item.addEventListener('action', () => { menuActions++; });

    const sep = NSMenuItem.separatorItem();
    assert('NSMenuItem.separatorItem().isSeparatorItem', sep.isSeparatorItem, true);

    appSubmenu.addItem(item);
    appSubmenu.addItem(sep);
    appMenuItem.submenu = appSubmenu;
    rootMenu.addItem(appMenuItem);
    assert('rootMenu.items[0] === appMenuItem', rootMenu.items[0], appMenuItem);
    assert('appSubmenu.items.length === 2', appSubmenu.items.length, 2);

    appSubmenu.performActionForItemAtIndex(0);
    await new Promise((r) => setTimeout(r, 20));
    assert('NSMenuItem performActionForItemAtIndex dispatches action', menuActions, 1);

    application.mainMenu = rootMenu;
    assert('application.mainMenu === rootMenu', application.mainMenu, rootMenu);

    // Unreferenced NSMenu/NSMenuItem tree rooted ONLY by application.mainMenu must keep listeners across GC
    const pumpMajorGC = async () => {
      // Sliding old-gen object slabs force full Major GC in both Debug and Release.
      /** @type {object[][]} */ const ring = [];
      for (let round = 0; round < 12; round++) {
        const slab = [];
        for (let j = 0; j < 60000; j++) slab.push({ round, j, s: 'm-' + j });
        ring.push(slab);
        if (ring.length > 6) ring.shift();
        for (let i = 0; i < 16; i++) new Uint8Array(4 << 20);
        await new Promise((r) => setTimeout(r, 10));
      }
      ring.length = 0;
      await new Promise((r) => setTimeout(r, 20));
    };

    let gcSurvivingActions = 0;
    const orphanRef = (() => {
      const gcBar = new NSMenu('Main');
      const top = new NSMenuItem('File', '');
      const sub = new NSMenu('File');
      const loose = new NSMenuItem('New', 'n');
      loose.addEventListener('action', () => { gcSurvivingActions++; });
      sub.addItem(loose);
      top.submenu = sub;
      gcBar.addItem(top);
      application.mainMenu = gcBar;

      const orphan = new NSMenuItem('Orphan Control', '');
      return new WeakRef(orphan);
    })();
    await pumpMajorGC();
    assert('GC control (unowned NSMenuItem) collected', orphanRef.deref() === undefined, true);

    const survivingSub = application.mainMenu?.items[0]?.submenu ?? null;
    if (survivingSub) survivingSub.performActionForItemAtIndex(0);
    await new Promise((r) => setTimeout(r, 20));
    assert('NSMenuItem action listener survives GC when only application.mainMenu roots it', gcSurvivingActions, 1);

    // removeAllItems must drop ownership so removed items become collectable
    const { clearedRef, clearedControlRef } = (() => {
      const doomed = new NSMenuItem('Cleared Item', '');
      appSubmenu.addItem(doomed);
      const o2 = new NSMenuItem('Orphan Control 2', '');
      return { clearedRef: new WeakRef(doomed), clearedControlRef: new WeakRef(o2) };
    })();
    appSubmenu.removeAllItems();
    assert('appSubmenu.items.length after removeAllItems', appSubmenu.items.length, 0);
    await pumpMajorGC();
    assert('GC control 2 (unowned NSMenuItem) collected', clearedControlRef.deref() === undefined, true);
    assert('NSMenu.removeAllItems allows removed item wrapper to be collected', clearedRef.deref() === undefined, true);

    // NSEvent non-constructable & descriptor contract
    assert('new NSEvent() throws TypeError', caught(() => new /** @type {any} */ (NSEvent)()) instanceof TypeError, true);
    assert('NSEvent.modifierFlags is array', Array.isArray(NSEvent.modifierFlags), true);
    for (const prop of ['type', 'locationInWindow', 'modifierFlags', 'keyCode', 'characters', 'charactersIgnoringModifiers', 'buttonNumber', 'clickCount', 'scrollingDeltaX', 'scrollingDeltaY']) {
      assert('NSEvent.prototype has ' + prop, prop in NSEvent.prototype, true);
    }
  } catch (err) {
    assert('stepControlsMenuStyle unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
