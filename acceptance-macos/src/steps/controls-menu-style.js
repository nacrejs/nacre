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
