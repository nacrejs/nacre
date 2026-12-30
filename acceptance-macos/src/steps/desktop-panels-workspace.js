import { assert, caught } from '../support.js';

export async function stepDesktopPanelsWorkspace() {
  console.log('--- UTType, NSSavePanel, NSOpenPanel, NSStatusBar, NSVisualEffectView, NSPanel, NSWorkspace ---');

  try {
    // 1. UTType
    assert('new UTType() throws TypeError', caught(() => new /** @type {any} */ (UTType)()) instanceof TypeError, true);
    const pngType = UTType.typeWithFilenameExtension('png');
    const txtType = UTType.typeWithIdentifier('public.plain-text');
    assert('UTType.typeWithFilenameExtension png', pngType instanceof UTType, true);
    assert('pngType.identifier', pngType ? pngType.identifier : '', 'public.png');
    assert('pngType.preferredFilenameExtension', pngType ? pngType.preferredFilenameExtension : '', 'png');
    assert('UTType.typeWithIdentifier public.plain-text', txtType instanceof UTType, true);
    assert('UTType.typeWithIdentifier unknown returns null', UTType.typeWithIdentifier('com.nacre.nonexistent.999'), null);

    // 2. NSSavePanel & NSOpenPanel
    assert('new NSSavePanel() throws TypeError', caught(() => new /** @type {any} */ (NSSavePanel)()) instanceof TypeError, true);
    assert('new NSOpenPanel() throws TypeError', caught(() => new /** @type {any} */ (NSOpenPanel)()) instanceof TypeError, true);

    const savePanel = NSSavePanel.savePanel();
    assert('savePanel instanceof NSSavePanel', savePanel instanceof NSSavePanel, true);
    assert('savePanel instanceof NSPanel', savePanel instanceof NSPanel, true);
    savePanel.title = 'Save Test';
    savePanel.prompt = 'Save';
    savePanel.message = 'Choose destination';
    savePanel.nameFieldLabel = 'File:';
    savePanel.nameFieldStringValue = 'demo.txt';
    savePanel.canCreateDirectories = true;
    savePanel.canSelectHiddenExtension = true;
    savePanel.isExtensionHidden = false;
    savePanel.showsHiddenFiles = false;
    savePanel.showsTagField = false;
    savePanel.allowsOtherFileTypes = true;
    savePanel.treatsFilePackagesAsDirectories = false;
    savePanel.directoryURL = new URL('file://' + application.fileSystem.temporary);
    if (txtType) savePanel.allowedContentTypes = [txtType];

    assert('savePanel.title', savePanel.title, 'Save Test');
    assert('savePanel.prompt', savePanel.prompt, 'Save');
    assert('savePanel.message', savePanel.message, 'Choose destination');
    assert('savePanel.nameFieldStringValue', savePanel.nameFieldStringValue, 'demo.txt');
    assert('savePanel.canCreateDirectories', savePanel.canCreateDirectories, true);
    assert('savePanel.allowedContentTypes.length', savePanel.allowedContentTypes.length, txtType ? 1 : 0);
    assert('savePanel.directoryURL instanceof URL', savePanel.directoryURL instanceof URL, true);

    const openPanel = NSOpenPanel.openPanel();
    assert('openPanel instanceof NSOpenPanel', openPanel instanceof NSOpenPanel, true);
    assert('openPanel instanceof NSSavePanel', openPanel instanceof NSSavePanel, true);
    openPanel.canChooseFiles = true;
    openPanel.canChooseDirectories = true;
    openPanel.allowsMultipleSelection = true;
    openPanel.resolvesAliases = false;
    assert('openPanel.canChooseFiles', openPanel.canChooseFiles, true);
    assert('openPanel.canChooseDirectories', openPanel.canChooseDirectories, true);
    assert('openPanel.allowsMultipleSelection', openPanel.allowsMultipleSelection, true);
    assert('openPanel.resolvesAliases', openPanel.resolvesAliases, false);
    assert('Array.isArray(openPanel.URLs)', Array.isArray(openPanel.URLs), true);

    // 3. NSStatusBar & NSStatusItem
    assert('new NSStatusBar() throws TypeError', caught(() => new /** @type {any} */ (NSStatusBar)()) instanceof TypeError, true);
    assert('new NSStatusItem() throws TypeError', caught(() => new /** @type {any} */ (NSStatusItem)()) instanceof TypeError, true);

    const bar = NSStatusBar.systemStatusBar;
    assert('NSStatusBar.systemStatusBar is NSStatusBar', bar instanceof NSStatusBar, true);
    assert('typeof bar.isVertical === boolean', typeof bar.isVertical, 'boolean');
    assert('bar.thickness > 0', bar.thickness > 0, true);
    assert('NSStatusBar.variableLength < 0', NSStatusBar.variableLength < 0, true);
    assert('NSStatusBar.squareLength < 0', NSStatusBar.squareLength < 0, true);

    const statusItem = bar.statusItemWithLength(NSStatusBar.variableLength);
    assert('statusItem instanceof NSStatusItem', statusItem instanceof NSStatusItem, true);
    assert('statusItem.statusBar === bar', statusItem.statusBar, bar);
    assert('statusItem.button instanceof NSStatusBarButton', statusItem.button instanceof NSStatusBarButton, true);
    assert('statusItem.button instanceof NSButton', statusItem.button instanceof NSButton, true);
    if (statusItem.button) {
      statusItem.button.title = 'Nacre';
      assert('statusItem.button.title', statusItem.button.title, 'Nacre');
    }
    const statusMenu = new NSMenu('Status');
    statusMenu.addItem(new NSMenuItem('Ping', ''));
    statusItem.menu = statusMenu;
    assert('statusItem.menu === statusMenu', statusItem.menu, statusMenu);
    statusItem.behavior = ['removalAllowed'];
    assert('statusItem.behavior[0]', statusItem.behavior[0], 'removalAllowed');
    statusItem.isVisible = false;
    assert('statusItem.isVisible = false', statusItem.isVisible, false);
    bar.removeStatusItem(statusItem);

    // Unreferenced NSStatusItem + NSMenuItem must survive GC until removeStatusItem
    let statusItemActionCount = 0;
    const { statusItemWeak, statusMenuWeak, statusOrphanWeak } = (() => {
      const sItemRef = bar.statusItemWithLength(NSStatusBar.variableLength);
      const sMenu = new NSMenu('GC Status');
      const sItem = new NSMenuItem('Status Action', '');
      sItem.addEventListener('action', () => { statusItemActionCount++; });
      sMenu.addItem(sItem);
      sItemRef.menu = sMenu;
      const unattached = new NSMenuItem('Unattached Status Control', '');
      return {
        statusItemWeak: new WeakRef(sItemRef),
        statusMenuWeak: new WeakRef(sMenu),
        statusOrphanWeak: new WeakRef(unattached),
      };
    })();
    for (let round = 0; round < 6; round++) {
      await new Promise((r) => setTimeout(r, 20));
      for (let i = 0; i < 24; i++) new Uint8Array(4 << 20);
      for (let i = 0; i < 20; i++) {
        /** @type {object[]} */ const junk = [];
        for (let j = 0; j < 3000; j++) junk.push({ round, i, j, s: 'sb-' + j });
      }
    }
    await new Promise((r) => setTimeout(r, 20));
    assert('GC control for status bar collected', statusOrphanWeak.deref() === undefined, true);
    const liveStatusItem = statusItemWeak.deref();
    const liveStatusMenu = statusMenuWeak.deref();
    assert('unreferenced NSStatusItem survives GC', liveStatusItem instanceof NSStatusItem, true);
    if (liveStatusMenu) {
      liveStatusMenu.performActionForItemAtIndex(0);
      await new Promise((r) => setTimeout(r, 20));
    }
    assert('NSStatusItem menu item listener survives GC', statusItemActionCount, 1);
    if (liveStatusItem) bar.removeStatusItem(liveStatusItem);

    // 4. NSVisualEffectView, NSPanel, NSWindow extras & sheet
    const vfx = new NSVisualEffectView(new CGRect(0, 0, 200, 140));
    assert('vfx instanceof NSVisualEffectView', vfx instanceof NSVisualEffectView, true);
    assert('vfx instanceof NSView', vfx instanceof NSView, true);
    vfx.material = 'sidebar';
    vfx.blendingMode = 'behindWindow';
    vfx.state = 'active';
    vfx.isEmphasized = true;
    assert('vfx.material', vfx.material, 'sidebar');
    assert('vfx.blendingMode', vfx.blendingMode, 'behindWindow');
    assert('vfx.state', vfx.state, 'active');
    assert('vfx.isEmphasized', vfx.isEmphasized, true);

    const panel = new NSPanel(
      new CGRect(0, 0, 240, 160),
      { styleMask: ['titled', 'closable'], backing: 'buffered', defer: false }
    );
    assert('panel instanceof NSPanel', panel instanceof NSPanel, true);
    assert('panel instanceof NSWindow', panel instanceof NSWindow, true);
    panel.isFloatingPanel = true;
    panel.becomesKeyOnlyIfNeeded = true;
    panel.worksWhenModal = true;
    assert('panel.isFloatingPanel', panel.isFloatingPanel, true);
    assert('panel.becomesKeyOnlyIfNeeded', panel.becomesKeyOnlyIfNeeded, true);
    assert('panel.worksWhenModal', panel.worksWhenModal, true);

    const hostWin = new NSWindow(
      new CGRect(0, 0, 360, 240),
      { styleMask: ['titled', 'closable', 'resizable'], backing: 'buffered', defer: false }
    );
    hostWin.toolbarStyle = 'unified';
    hostWin.isMovableByWindowBackground = true;
    hostWin.level = 3;
    hostWin.collectionBehavior = ['fullScreenPrimary'];
    assert('hostWin.toolbarStyle', hostWin.toolbarStyle, 'unified');
    assert('hostWin.isMovableByWindowBackground', hostWin.isMovableByWindowBackground, true);
    assert('hostWin.level === 3', hostWin.level, 3);
    assert('hostWin.collectionBehavior includes fullScreenPrimary', hostWin.collectionBehavior.includes('fullScreenPrimary'), true);

    const sheetWin = new NSWindow(
      new CGRect(0, 0, 220, 120),
      { styleMask: ['titled'], backing: 'buffered', defer: false }
    );
    hostWin.makeKeyAndOrderFront(null);
    const sheetPromise = hostWin.beginSheet(sheetWin);
    await new Promise((r) => setTimeout(r, 20));
    assert('hostWin.sheets.length === 1', hostWin.sheets.length, 1);
    assert('hostWin.attachedSheet === sheetWin', hostWin.attachedSheet, sheetWin);
    assert('sheetWin.sheetParent === hostWin', sheetWin.sheetParent, hostWin);
    hostWin.endSheet(sheetWin, { returnCode: 'OK' });
    const sheetResult = await sheetPromise;
    assert('hostWin.beginSheet resolved OK', sheetResult, 'OK');

    // Also test savePanel beginSheetModalForWindow + programmatic cancel
    const panelPromise = savePanel.beginSheetModalForWindow(hostWin);
    setTimeout(() => { savePanel.cancel(null); }, 20);
    const panelResult = await panelPromise;
    assert('savePanel.beginSheetModalForWindow cancel resolves cancel', panelResult, 'cancel');

    for (const evName of /** @type {const} */ ([
      'windowwillenterfullscreen',
      'windowdidenterfullscreen',
      'windowwillexitfullscreen',
      'windowdidexitfullscreen',
      'windowwillminiaturize',
      'windowdidminiaturize',
      'windowdiddeminiaturize',
      'windowdidchangebackingproperties',
    ])) {
      const fn = () => {};
      hostWin.addEventListener(evName, fn);
      hostWin.removeEventListener(evName, fn);
    }
    assert('window fullscreen/miniaturize/backing events subscribe cleanly', true, true);

    panel.close();
    sheetWin.close();
    hostWin.close();

    // 5. NSWorkspace
    assert('new NSWorkspace() throws TypeError', caught(() => new /** @type {any} */ (NSWorkspace)()) instanceof TypeError, true);
    const ws = NSWorkspace.sharedWorkspace;
    assert('NSWorkspace.sharedWorkspace is NSWorkspace', ws instanceof NSWorkspace, true);
    assert('typeof ws.accessibilityDisplayShouldReduceMotion === boolean', typeof ws.accessibilityDisplayShouldReduceMotion, 'boolean');
    assert('typeof ws.accessibilityDisplayShouldReduceTransparency === boolean', typeof ws.accessibilityDisplayShouldReduceTransparency, 'boolean');
    assert('typeof ws.accessibilityDisplayShouldIncreaseContrast === boolean', typeof ws.accessibilityDisplayShouldIncreaseContrast, 'boolean');
    assert('typeof ws.accessibilityDisplayShouldDifferentiateWithoutColor === boolean', typeof ws.accessibilityDisplayShouldDifferentiateWithoutColor, 'boolean');
    assert('typeof ws.accessibilityDisplayShouldInvertColors === boolean', typeof ws.accessibilityDisplayShouldInvertColors, 'boolean');

    const icon = ws.iconForFile('/System/Library/CoreServices/Finder.app');
    assert('ws.iconForFile returns NSImage', icon instanceof NSImage, true);
    const finderURL = ws.URLForApplicationWithBundleIdentifier('com.apple.finder');
    assert('ws.URLForApplicationWithBundleIdentifier finder is URL', finderURL instanceof URL, true);
    const missingApp = ws.URLForApplicationWithBundleIdentifier('com.nacre.nonexistent.app.999');
    assert('ws.URLForApplicationWithBundleIdentifier missing returns null', missingApp, null);
    const httpApp = ws.URLForApplicationToOpenURL('https://example.com');
    assert('ws.URLForApplicationToOpenURL https returns URL or null', httpApp === null || httpApp instanceof URL, true);
    assert('ws.openURL invalid returns false', ws.openURL('not valid url :::'), false);

    for (const evName of /** @type {const} */ ([
      'willsleep',
      'didwake',
      'screensdidsleep',
      'screensdidwake',
      'sessiondidbecomeactive',
      'sessiondidresignactive',
      'accessibilitydisplayoptionsdidchange',
    ])) {
      const fn = () => {};
      ws.addEventListener(evName, fn);
      ws.removeEventListener(evName, fn);
    }
    assert('NSWorkspace events subscribe cleanly', true, true);
  } catch (err) {
    assert('stepDesktopPanelsWorkspace unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
