// Upper-layer classes do not inherit from NSObject.
//
// NSObject belongs to the lower layer: iOS's class hierarchy is mapped as it is. The upper-layer
// APIs we define ourselves (the Web-standard WebSocket, WebContents / Session modeled on Electron,
// the objects on application) should not carry ObjC concepts: those that dispatch events inherit
// directly from EventTarget, those that do not inherit from nothing. Lower-layer classes still
// inherit from NSObject.


/** @param {import("../main.js").StepContext} ctx */
export function stepUpperLayer(ctx) {
  const { assert } = ctx;
  console.log('--- 上层的类不继承 NSObject ---');
  const socket = new WebSocket('wss://echo.websocket.org');
  socket.close();
  // Those that dispatch events: inherit directly from EventTarget
  /** @type {[string, Function, unknown][]} */
  const withEvents = [
    ['WebSocket', WebSocket, socket],
    ['Network', Network, application.network],
  ];
  for (const [name, cls, instance] of withEvents) {
    assert('上层：' + name + ' 的父类是 EventTarget',
           Object.getPrototypeOf(cls.prototype) === EventTarget.prototype, true);
    assert('上层：' + name + ' 的实例不是 NSObject', instance instanceof NSObject, false);
    assert('上层：' + name + ' 的实例是 EventTarget', instance instanceof EventTarget, true);
  }
  // Those that do not dispatch events: inherit from nothing, like the Web's Storage and Crypto
  /** @type {[string, Function, unknown][]} */
  const withoutEvents = [
    ['FileSystem', FileSystem, application.fileSystem],
    ['Keychain', Keychain, application.keychain],
    ['NativeModules', NativeModules, application.nativeModules],
    ['Blob', Blob, new Blob(['x'])],
  ];
  for (const [name, cls, instance] of withoutEvents) {
    assert('上层：' + name + ' 不继承任何类',
           Object.getPrototypeOf(cls.prototype) === Object.prototype, true);
    assert('上层：' + name + ' 的实例不是 NSObject', instance instanceof NSObject, false);
    assert('上层：' + name + ' 的实例不是 EventTarget', instance instanceof EventTarget, false);
    assert('上层：' + name + ' 没有 addEventListener',
           typeof /** @type {any} */ (instance).addEventListener, 'undefined');
  }
  // Upper-layer Web classes can be subclassed as on the Web
  class MySocket extends WebSocket { kind() { return 'mine'; } }
  const subSocket = new MySocket('wss://127.0.0.1:1');
  assert('上层：继承 WebSocket 能 new，是子类也是 WebSocket',
         [subSocket instanceof MySocket, subSocket instanceof WebSocket, subSocket.kind(), subSocket.readyState].join(' '),
         'true true mine 0');
  subSocket.close();
  class MyBlob extends Blob { kind() { return 'mine'; } }
  const mine = new MyBlob(['xyz'], { type: 'text/plain' });
  assert('上层：继承 Blob 能 new，size 和 type 照常',
         [mine instanceof MyBlob, mine instanceof Blob, mine.kind(), mine.size, mine.type].join(' '),
         'true true mine 3 text/plain');
  mine.text().then((text) => assert('上层：继承 Blob 读得出内容', text, 'xyz'));
  // Blob no longer goes through NSObject's construction; its own behavior is unchanged: it can be
  // created and its content read
  const blob = new Blob(['hello'], { type: 'text/plain' });
  assert('上层：Blob 照常建得出来，size 和 type 对', blob.size + ' ' + blob.type, '5 text/plain');
  // The lower layer is unchanged
  assert('底层：UIView 还是 NSObject', new UIView() instanceof NSObject, true);
  assert('底层：NSUserDefaults（application.storage）还是 NSObject', application.storage instanceof NSObject, true);
}
