// Acceptance step for ContentResolver, View ReceiveContent (Android 12+), and Activity.canShare/share.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/** @param {() => Promise<unknown>} fn */
async function thrownAsync(fn) {
  try {
    await fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepContentShare(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. ContentResolver
  const cr = application.contentResolver;
  assert('contentShare: application.contentResolver instanceof ContentResolver', cr instanceof ContentResolver, true);
  assert('contentShare: contentResolver singleton reference is stable', application.contentResolver === cr, true);
  assert('contentShare: new ContentResolver() throws TypeError', thrown(() => new /** @type {any} */ (ContentResolver)()) instanceof TypeError, true);

  const shareFilePath = application.fileSystem.cache + '/nacre-content-share-test.txt';
  await application.fileSystem.writeText(shareFilePath, 'Hello Nacre Share');

  const eReadMissing = await thrownAsync(() => cr.read('content://com.example.nonexistent/item'));
  assert('contentShare: contentResolver.read nonexistent rejects DOMException',
    eReadMissing instanceof DOMException && (eReadMissing.name === 'NotFoundError' || eReadMissing.name === 'NotReadableError'),
    true);
  assert('contentShare: contentResolver.read empty rejects TypeError',
    (await thrownAsync(() => cr.read(''))) instanceof TypeError,
    true);

  // 2. ReceiveContent (API 31+)
  const clip = new ClipData({
    label: 'drop',
    items: [
      { text: 'keep me' },
      { text: 'consume me' },
    ],
  });
  const evManual = new ReceiveContentEvent('receivecontent', { clip, source: 'clipboard', remaining: null });
  assert('contentShare: ReceiveContentEvent instanceof Event', evManual instanceof Event, true);
  assert('contentShare: ReceiveContentEvent.clip === clip', evManual.clip === clip && evManual.source === 'clipboard' && evManual.remaining === null, true);

  if (Build.VERSION.SDK_INT >= 31) {
    const et = new EditText(activity);
    assert('contentShare: detached performReceiveContent throws InvalidStateError',
      (() => {
        const err = thrown(() => et.performReceiveContent?.({ clip }));
        return err instanceof DOMException && err.name === 'InvalidStateError';
      })(),
      true);

    et.receiveContentMimeTypes = ['text/*'];
    assert('contentShare: receiveContentMimeTypes roundtrip', et.receiveContentMimeTypes?.join(','), 'text/*');
    assert('contentShare: empty string in receiveContentMimeTypes throws TypeError',
      thrown(() => { et.receiveContentMimeTypes = ['']; }) instanceof TypeError,
      true);

    const root = new FrameLayout(activity);
    root.addView(et, new FrameLayoutParams(FrameLayoutParams.MATCH_PARENT, FrameLayoutParams.WRAP_CONTENT));
    const laidOut = new Promise((resolve) => {
      et.addEventListener('layout', () => resolve(true), { once: true });
      setTimeout(() => resolve(false), 3000);
    });
    activity.setContentView(root);
    await laidOut;

    let gotSource = '';
    et.addEventListener('receivecontent', (ev) => {
      gotSource = ev.source;
      // Consume first item, leave only the second item as remaining
      if (ev.clip.items.length > 1) {
        ev.remaining = new ClipData({ label: 'rest', items: [{ text: ev.clip.items[0].text || 'rem' }] });
      } else {
        ev.remaining = null;
      }
    });

    const unconsumed = et.performReceiveContent?.({
      clip,
      source: 'app',
      isPlainTextRequested: true,
      linkUri: 'https://nacre.dev',
    });
    assert('contentShare: performReceiveContent triggered receivecontent listener', gotSource, 'app');
    assert('contentShare: performReceiveContent handled ClipData without throwing',
      unconsumed === null || unconsumed instanceof ClipData,
      true);

    // Full consumption
    const singleClip = new ClipData({ items: [{ text: 'single' }] });
    const unconsumed2 = et.performReceiveContent?.({ clip: singleClip, source: 'clipboard' });
    assert('contentShare: ev.remaining = null consumes everything', unconsumed2, null);

    et.receiveContentMimeTypes = [];
    assert('contentShare: cleared receiveContentMimeTypes is empty', et.receiveContentMimeTypes?.length, 0);
  }

  // 3. Activity.canShare & ShareFileProvider content:// URI + share validation
  assert('contentShare: canShare empty {} is false', activity.canShare({}), false);
  assert('contentShare: canShare text is true', activity.canShare({ text: 'Hello' }), true);
  assert('contentShare: canShare file in cache is true',
    activity.canShare({ files: [{ path: shareFilePath, name: 'greeting.txt' }] }),
    true);
  assert('contentShare: canShare missing file is false',
    activity.canShare({ files: [application.fileSystem.cache + '/missing-file.txt'] }),
    false);
  assert('contentShare: canShare directory is false',
    activity.canShare({ files: [application.fileSystem.cache] }),
    false);

  const inspected = /** @type {any} */ (Activity)._inspectShare({
    text: 'Check this',
    url: 'https://nacre.dev',
    title: 'Greeting',
    files: [{ path: shareFilePath, name: 'greeting.txt' }],
  });
  assert('contentShare: ShareFileProvider builds content:// URI',
    Array.isArray(inspected.uris) && inspected.uris[0].startsWith('content://' + application.packageName + '.nacre.fileprovider/'),
    true);
  assert('contentShare: Share intent grants read URI permission', inspected.grantReadPermission, true);

  // ContentResolver.read on our ShareFileProvider content:// URI
  const blobFromCr = await cr.read(inspected.uris[0]);
  assert('contentShare: cr.read(ShareFileProvider URI) returns Blob with matching text',
    blobFromCr instanceof Blob && (await blobFromCr.text()) === 'Hello Nacre Share',
    true);
  assert('contentShare: cr.getType(ShareFileProvider URI) returns text/plain',
    cr.getType(inspected.uris[0]),
    'text/plain');

  const eShareEmpty = await thrownAsync(() => activity.share({}));
  assert('contentShare: share({}) rejects TypeError', eShareEmpty instanceof TypeError, true);

  const eShareMissing = await thrownAsync(() =>
    activity.share({ files: [application.fileSystem.cache + '/missing-share.txt'] }));
  assert('contentShare: share missing file rejects NotFoundError',
    eShareMissing instanceof DOMException && eShareMissing.name === 'NotFoundError',
    true);

  const eShareOutside = await thrownAsync(() =>
    activity.share({ files: ['/etc/hosts'] }));
  assert('contentShare: share outside sandbox rejects InvalidAccessError',
    eShareOutside instanceof DOMException && eShareOutside.name === 'InvalidAccessError',
    true);

  await application.fileSystem.remove(shareFilePath);
}
