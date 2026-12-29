import { assert, caught, customEventWorks } from '../support.js';

export async function stepScreenAndWindow() {
  console.log('--- NSScreen & NSWindow ---');

  try {
    // NSScreen
    assert('new NSScreen() throws TypeError', caught(() => new /** @type {any} */ (NSScreen)()) instanceof TypeError, true);
    const screens = NSScreen.screens;
    assert('NSScreen.screens non-empty array', Array.isArray(screens) && screens.length >= 1, true);
    const main = NSScreen.mainScreen;
    assert('NSScreen.mainScreen is NSScreen', main instanceof NSScreen, true);
    if (main) {
      assert('NSScreen.frame is CGRect', main.frame instanceof CGRect, true);
      assert('NSScreen.visibleFrame is CGRect', main.visibleFrame instanceof CGRect, true);
      assert('NSScreen.backingScaleFactor > 0', main.backingScaleFactor > 0, true);
      assert('NSScreen.localizedName is string', typeof main.localizedName === 'string' && main.localizedName.length > 0, true);
    }

    // NSWindow construction & validation
    assert('new NSWindow missing args throws', caught(() => new /** @type {any} */ (NSWindow)()) instanceof TypeError, true);
    assert(
      'new NSWindow invalid styleMask throws',
      caught(() => new NSWindow(new CGRect(0, 0, 200, 200), { styleMask: /** @type {any} */ (['notAStyle']), backing: 'buffered', defer: false })) instanceof TypeError,
      true
    );
    assert(
      'new NSWindow invalid backing throws',
      caught(() => new NSWindow(new CGRect(0, 0, 200, 200), { styleMask: ['titled'], backing: /** @type {any} */ ('invalidBacking'), defer: false })) instanceof TypeError,
      true
    );

    const win = new NSWindow(
      new CGRect(80, 120, 420, 320),
      { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
    );
    assert('win instanceof NSWindow', win instanceof NSWindow, true);
    assert('win.isVisible initially false', win.isVisible, false);

    // Properties read/write
    win.title = 'Nacre macOS Test 🪟';
    assert('win.title UTF-16 & emoji', win.title, 'Nacre macOS Test 🪟');
    win.minSize = new CGSize(200, 150);
    assert('win.minSize width', win.minSize.width, 200);
    win.maxSize = new CGSize(1600, 1200);
    assert('win.maxSize height', win.maxSize.height, 1200);
    win.hasShadow = true;
    assert('win.hasShadow', win.hasShadow, true);
    win.isOpaque = false;
    assert('win.isOpaque', win.isOpaque, false);
    win.backgroundColor = NSColor.windowBackgroundColor;
    assert('win.backgroundColor is NSColor', win.backgroundColor instanceof NSColor, true);
    win.titleVisibility = 'hidden';
    assert('win.titleVisibility', win.titleVisibility, 'hidden');
    win.titleVisibility = 'visible';
    win.titlebarAppearsTransparent = true;
    assert('win.titlebarAppearsTransparent', win.titlebarAppearsTransparent, true);
    assert('win.backingScaleFactor > 0', win.backingScaleFactor > 0, true);
    assert('win.contentView is NSView', win.contentView instanceof NSView, true);

    // Show window & verify application.windows
    win.center();
    win.makeKeyAndOrderFront(null);
    assert('win.isVisible after makeKeyAndOrderFront', win.isVisible, true);
    assert('application.windows includes win', application.windows.includes(win), true);

    // Resize & windowdidresize
    let resized = 0;
    win.addEventListener('windowdidresize', () => { resized++; });
    win.setFrame(new CGRect(100, 100, 500, 360), { display: true });
    await new Promise((r) => setTimeout(r, 20));
    assert('win.frame width updated', win.frame.width, 500);
    assert('win.windowdidresize fired', resized >= 1, true);

    // Sync windowshouldclose with preventDefault()
    let shouldCloseEvents = 0;
    let willCloseEvents = 0;
    const blockClose = (/** @type {Event} */ e) => {
      shouldCloseEvents++;
      assert('windowshouldclose is cancelable', e.cancelable, true);
      e.preventDefault();
    };
    win.addEventListener('windowshouldclose', blockClose);
    win.addEventListener('windowwillclose', () => { willCloseEvents++; });
    win.performClose(null);
    await new Promise((r) => setTimeout(r, 20));
    assert('windowshouldclose fired when performClose called', shouldCloseEvents, 1);
    assert('win stayed visible when preventDefault() called', win.isVisible, true);
    assert('windowwillclose did NOT fire when prevented', willCloseEvents, 0);

    // Now allow close
    win.removeEventListener('windowshouldclose', blockClose);
    win.performClose(null);
    await new Promise((r) => setTimeout(r, 20));
    assert('win hidden/closed when performClose not prevented', win.isVisible, false);
    assert('windowwillclose fired after close allowed', willCloseEvents, 1);
    assert('NSWindow custom event works', customEventWorks(win, 'custom:win'), 'once');
  } catch (err) {
    assert('stepScreenAndWindow unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
