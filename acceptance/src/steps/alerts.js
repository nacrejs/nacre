// System alerts and the share sheet: UIAlertController, UIAlertAction, UIActivityViewController.
//
// The acceptance tests run automatically, and nobody taps the buttons on the alerts. So there are
// three layers:
//   1. What can be checked without presenting (defaults, reading and writing, what wrong values
//      throw): runs synchronously
//   2. What needs presenting: shown without animation, dismissed by code right away, waiting until
//      it is gone
//   3. What can only be checked with real touches (tapping a button fires an event, sharing
//      completes): three buttons are left for a person to tap; the automated run does not check this
//      layer

import { collectGarbage, customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {import("../main.js").StepContext} ctx */
export function stepAlerts(ctx) {
  const { assert, vc } = ctx;

  console.log('--- 系统弹窗和分享面板 ---');
  // Create the section now: the presenting part only starts after other steps have finished
  // presenting, and creating it then would put it in the wrong place
  const host = ctx.section('系统弹窗和分享面板（点这些按钮）', 44);

  /**
   * Asserts that a piece of code throws a TypeError whose message contains the given text.
   *
   * @param {string} label
   * @param {() => unknown} fn
   * @param {string} needle
   */
  const rejects = (label, fn, needle) => {
    try {
      fn();
      console.log('  ✗ ' + label + '：居然通过了');
    } catch (err) {
      const message = String(/** @type {Error} */ (err).message);
      const passed = err instanceof TypeError && message.includes(needle);
      console.log((passed ? '  ✓ ' : '  ✗ ') + label + '：' + message +
                  (passed ? '' : '（期望是 TypeError，并且提到 ' + needle + '）'));
    }
  };

  // ===== UIAlertAction: one button of an alert =====

  rejects('UIAlertAction 不能 new',
          // @ts-expect-error the constructor is not public
          () => new UIAlertAction(),
          'UIAlertAction');

  const ok = UIAlertAction.actionWithTitle('好', { style: 'default' });
  assert('actionWithTitle 给的是 UIAlertAction', ok instanceof UIAlertAction, true);
  assert('按钮：标题', ok.title, '好');
  assert('按钮：样式', ok.style, 'default');
  assert('按钮：默认可以点', ok.isEnabled, true);
  ok.isEnabled = false;
  assert('按钮：isEnabled 写得进去', ok.isEnabled, false);
  // @ts-expect-error a boolean in the types; at run time it is converted per Web IDL
  ok.isEnabled = 1;
  assert('按钮：isEnabled = 1 转成 true', ok.isEnabled, true);

  const cancel = UIAlertAction.actionWithTitle('取消', { style: 'cancel' });
  const destroy = UIAlertAction.actionWithTitle('删除', { style: 'destructive' });
  assert('取消样式读得回来', cancel.style, 'cancel');
  assert('破坏性样式读得回来', destroy.style, 'destructive');
  assert('每次调工厂得到新的对象',
         UIAlertAction.actionWithTitle('好', { style: 'default' }) !== ok, true);

  // The title is converted to a string per Web IDL. null gives an empty string: in practice the
  // system does not accept a button without a title (it throws an exception on the iPhone), but an
  // empty string is fine
  // @ts-expect-error a string in the types
  assert('标题给数字：转成字符串', UIAlertAction.actionWithTitle(5, { style: 'default' }).title, '5');
  // @ts-expect-error a string in the types
  assert('标题给 null：空串', UIAlertAction.actionWithTitle(null, { style: 'default' }).title, '');

  rejects('不认识的按钮样式',
          // @ts-expect-error no such style
          () => UIAlertAction.actionWithTitle('好', { style: 'primary' }),
          'expected one of');
  rejects('按钮没给样式',
          // @ts-expect-error style is missing
          () => UIAlertAction.actionWithTitle('好', {}),
          'style');
  rejects('按钮没给 options',
          // @ts-expect-error options are missing
          () => UIAlertAction.actionWithTitle('好'),
          'style');
  rejects('按钮的标题是只读的',
          // @ts-expect-error read-only
          () => { ok.title = '行'; },
          'title');
  rejects('按钮的样式是只读的',
          // @ts-expect-error read-only
          () => { ok.style = 'cancel'; },
          'style');

  // Events: can be subscribed and unsubscribed, unknown names are treated as custom events. They
  // are only dispatched by the system on a real tap, which the automated run cannot check; here
  // only the listener hookup is checked
  let heard = 0;
  const onTriggered = () => { heard++; };
  ok.addEventListener('click', onTriggered);
  ok.dispatchEvent(new Event('click'));
  assert('按钮：监听器接得上（自己派发一次）', heard, 1);
  ok.removeEventListener('click', onTriggered);
  ok.dispatchEvent(new Event('click'));
  assert('按钮：退订之后不再收到', heard, 1);
  assert('按钮上不认识的事件名：当自定义事件', customEventWorks(ok, 'not-a-real-event'), '收到一次');

  // ===== UIAlertController: alerts and action sheets =====

  rejects('UIAlertController 不能 new',
          // @ts-expect-error the constructor is not public
          () => new UIAlertController(),
          'UIAlertController');

  const alert = UIAlertController.alertControllerWithTitle('删除这张照片？', {
    message: '删除之后不能恢复。',
    preferredStyle: 'alert',
  });
  assert('工厂给的是 UIAlertController', alert instanceof UIAlertController, true);
  assert('它也是 UIViewController', alert instanceof UIViewController, true);
  assert('提示框：标题', alert.title, '删除这张照片？');
  assert('提示框：说明', alert.message, '删除之后不能恢复。');
  assert('提示框：样式', alert.preferredStyle, 'alert');
  assert('提示框：默认严重程度', alert.severity, 'default');
  assert('提示框：一开始没有按钮', alert.actions.length, 0);
  assert('提示框：一开始没有输入框', alert.textFields.length, 0);
  assert('提示框：一开始没有首选按钮', alert.preferredAction, null);

  const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
  assert('底部菜单：样式', sheet.preferredStyle, 'actionSheet');
  assert('底部菜单：没给标题就是 null', sheet.title, null);
  assert('底部菜单：没给说明就是 null', sheet.message, null);
  assert('底部菜单：textFields 是空数组', sheet.textFields.length, 0);

  rejects('不认识的弹窗样式',
          // @ts-expect-error that is the Web's term
          () => UIAlertController.alertControllerWithTitle('标题', { preferredStyle: 'modal' }),
          'expected one of');
  rejects('弹窗没给样式',
          // @ts-expect-error preferredStyle is missing
          () => UIAlertController.alertControllerWithTitle('标题', { message: '说明' }),
          'preferredStyle');
  rejects('弹窗没给 options',
          // @ts-expect-error options are missing
          () => UIAlertController.alertControllerWithTitle('标题'),
          'preferredStyle');

  // ---- Title, message, severity ----
  alert.title = '换个标题';
  assert('标题写得进去', alert.title, '换个标题');
  alert.title = null;
  assert('标题可以写成 null', alert.title, null);
  alert.message = '换个说明';
  assert('说明写得进去', alert.message, '换个说明');
  // @ts-expect-error a string or null in the types
  alert.message = 5;
  assert('说明给数字：转成字符串', alert.message, '5');
  alert.message = null;
  assert('说明可以写成 null', alert.message, null);
  alert.title = '删除这张照片？';
  alert.severity = 'critical';
  assert('严重程度写得进去', alert.severity, 'critical');
  alert.severity = 'default';
  assert('不认识的严重程度：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such value
    alert.severity = 'high';
  }, () => alert.severity), ENUM_IGNORED);
  rejects('弹窗的样式是只读的',
          // @ts-expect-error read-only
          () => { alert.preferredStyle = 'actionSheet'; },
          'preferredStyle');

  // ---- Adding buttons ----
  alert.addAction(ok);
  assert('加了一个按钮', alert.actions.length, 1);
  assert('读出来是同一个包装', alert.actions[0] === ok, true);
  alert.addAction(cancel);
  alert.addAction(destroy);
  assert('三个按钮，顺序就是加进去的顺序',
         alert.actions.map((a) => a.title).join(' / '), '好 / 取消 / 删除');
  rejects('一个弹窗只能有一个取消样式的按钮',
          () => alert.addAction(UIAlertAction.actionWithTitle('算了', { style: 'cancel' })),
          'cancel');
  assert('被拒之后按钮没有多出来', alert.actions.length, 3);
  rejects('addAction 给的不是按钮（颜色）',
          // @ts-expect-error a UIAlertAction is required
          () => alert.addAction(UIColor.redColor),
          'UIAlertAction');
  rejects('addAction 给的不是按钮（字符串）',
          // @ts-expect-error a UIAlertAction is required
          () => alert.addAction('好'),
          'UIAlertAction');
  // Measured (in a small program without UI): adding the same button twice is not stopped by the
  // system, and it appears twice in the array
  const twice = UIAlertController.alertControllerWithTitle('重复', { preferredStyle: 'alert' });
  const again = UIAlertAction.actionWithTitle('再来', { style: 'default' });
  twice.addAction(again);
  twice.addAction(again);
  assert('实测：同一个按钮加两次，系统里是两个', twice.actions.length, 2);
  assert('两个都是同一个包装', twice.actions[0] === again && twice.actions[1] === again, true);

  // ---- Preferred button ----
  alert.preferredAction = ok;
  assert('首选按钮写得进去', alert.preferredAction === ok, true);
  alert.preferredAction = null;
  assert('首选按钮可以写成 null', alert.preferredAction, null);
  rejects('首选按钮必须是这个弹窗里的',
          () => { alert.preferredAction = UIAlertAction.actionWithTitle('外人', { style: 'default' }); },
          'actions');
  assert('被拒之后还是 null', alert.preferredAction, null);
  rejects('首选按钮给的不是按钮',
          // @ts-expect-error a UIAlertAction or null is required
          () => { alert.preferredAction = '好'; },
          'preferredAction');
  alert.preferredAction = ok;

  // ---- Text fields ----
  const field = alert.addTextField();
  assert('addTextField 返回 UITextField', field instanceof UITextField, true);
  assert('弹窗里有一个输入框', alert.textFields.length, 1);
  assert('textFields 里就是返回的那个', alert.textFields[0] === field, true);
  field.placeholder = '输入 DELETE 确认';
  field.text = 'DELETE';
  assert('输入框照常配置：占位文字', alert.textFields[0].placeholder, '输入 DELETE 确认');
  assert('输入框照常配置：文字', alert.textFields[0].text, 'DELETE');
  const second = alert.addTextField();
  assert('再加一个：两个输入框', alert.textFields.length, 2);
  assert('顺序就是加进去的顺序', alert.textFields[1] === second, true);
  rejects('底部菜单不能加输入框', () => sheet.addTextField(), 'alert');
  assert('被拒之后底部菜单还是没有输入框', sheet.textFields.length, 0);

  // Measured values, not assertions: in a small program without UI they are custom (alert) and
  // popover (action sheet); whether the system resolves them to something else in a real App has
  // not been measured
  console.log('  实测：提示框的 modalPresentationStyle = ' + alert.modalPresentationStyle +
              '，底部菜单的 = ' + sheet.modalPresentationStyle);

  // ===== UIActivityViewController: the system share sheet =====

  rejects('分享面板必须给要分享的东西',
          // @ts-expect-error activityItems is missing
          () => new UIActivityViewController(),
          'activityItems');
  rejects('要分享的东西必须是数组',
          // @ts-expect-error an array is required
          () => new UIActivityViewController('一段文字'),
          'activityItems');
  rejects('分享不了的东西（视图）',
          // @ts-expect-error only strings, URLs and UIImage are accepted
          () => new UIActivityViewController([new UIView()]),
          'activityItems[0]');
  rejects('分享不了的东西（null）',
          // @ts-expect-error only strings, URLs and UIImage are accepted
          () => new UIActivityViewController(['文字', null]),
          'activityItems[1]');
  rejects('自定义的分享动作还不支持',
          // @ts-expect-error no such option
          () => new UIActivityViewController(['文字'], { applicationActivities: [{}] }),
          'applicationActivities');

  const share = new UIActivityViewController(['Nacre 验收', new URL('https://example.com/a?b=1')]);
  assert('new 出来的是 UIActivityViewController', share instanceof UIActivityViewController, true);
  assert('它也是 UIViewController', share instanceof UIViewController, true);
  assert('分享面板：默认不排除任何动作', share.excludedActivityTypes, null);
  assert('分享面板：默认不隐藏任何分区', share.excludedActivitySectionTypes.length, 0);
  assert('分享面板：默认允许突出显示一个动作', share.allowsProminentActivity, true);

  const dot = UIImage.imageNamed('JS/assets/dot');
  if (dot != null) {
    const withImage = new UIActivityViewController([dot, '配一句话']);
    assert('图片也能分享', withImage instanceof UIActivityViewController, true);
  } else {
    console.log('  ! 找不到 JS/assets/dot，分享图片这一条未验证');
  }
  // Measured (in a small program without UI): the system does not stop an empty array
  assert('实测：空数组建得出来',
         new UIActivityViewController([]) instanceof UIActivityViewController, true);

  share.excludedActivityTypes = ['airDrop', 'copyToPasteboard'];
  assert('排除的动作写得进去',
         /** @type {string[]} */ (share.excludedActivityTypes).join(' / '),
         'airDrop / copyToPasteboard');
  share.excludedActivityTypes = [];
  assert('排除的动作可以写成空数组',
         Array.isArray(share.excludedActivityTypes) && share.excludedActivityTypes.length, 0);
  share.excludedActivityTypes = null;
  assert('排除的动作可以写回 null', share.excludedActivityTypes, null);
  assert('不认识的分享动作：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such activity
    share.excludedActivityTypes = ['airDrop', 'wechat'];
  }, () => share.excludedActivityTypes), ENUM_IGNORED);
  assert('被拒之后原值不动', share.excludedActivityTypes, null);
  rejects('排除的动作不是数组',
          // @ts-expect-error an array or null is required
          () => { share.excludedActivityTypes = 'airDrop'; },
          'excludedActivityTypes');
  // All twenty activity names are accepted
  const everyType = /** @type {const} */ ([
    'postToFacebook', 'postToTwitter', 'postToWeibo', 'message', 'mail', 'print',
    'copyToPasteboard', 'assignToContact', 'saveToCameraRoll', 'addToReadingList',
    'postToFlickr', 'postToVimeo', 'postToTencentWeibo', 'airDrop', 'openInIBooks',
    'markupAsPDF', 'sharePlay', 'collaborationInviteWithLink', 'collaborationCopyLink',
    'addToHomeScreen',
  ]);
  share.excludedActivityTypes = [...everyType];
  assert('二十个动作名都写得进去、读得回来',
         /** @type {string[]} */ (share.excludedActivityTypes).join(','), everyType.join(','));
  share.excludedActivityTypes = null;

  share.excludedActivitySectionTypes = ['peopleSuggestions'];
  assert('隐藏的分区写得进去', share.excludedActivitySectionTypes.join(), 'peopleSuggestions');
  share.excludedActivitySectionTypes = [];
  assert('隐藏的分区可以写回空数组', share.excludedActivitySectionTypes.length, 0);
  assert('不认识的分区：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such section
    share.excludedActivitySectionTypes = ['apps'];
  }, () => share.excludedActivitySectionTypes), ENUM_IGNORED);
  rejects('隐藏的分区不是数组',
          // @ts-expect-error an array is required
          () => { share.excludedActivitySectionTypes = 'peopleSuggestions'; },
          'excludedActivitySectionTypes');

  share.allowsProminentActivity = false;
  assert('allowsProminentActivity 写得进去', share.allowsProminentActivity, false);
  share.allowsProminentActivity = true;

  // Events: complete can be subscribed; the three modal ones are still there; other names are
  // treated as custom events
  const onComplete = () => {};
  share.addEventListener('complete', onComplete);
  share.removeEventListener('complete', onComplete);
  share.addEventListener('dismiss', onComplete);
  share.removeEventListener('dismiss', onComplete);
  console.log('  ✓ 分享面板：complete 和 dismiss 都订得上');
  assert('分享面板上不认识的事件名：当自定义事件', customEventWorks(share, 'not-a-real-event'), '收到一次');
  // On alerts the page's three dismissal events cannot be listened for: they rely on the
  // presentation delegate, and in practice the system does not allow touching an alert's
  // presentation delegate (doing so throws an exception). Both styles are handled the same way
  for (const type of /** @type {const} */ (['beforedismiss', 'dismiss', 'dismissattempt'])) {
    assert('提示框上 ' + type + ' 当自定义事件', customEventWorks(alert, type), '收到一次');
  }
  assert('底部菜单上 dismiss 也当自定义事件', customEventWorks(sheet, 'dismiss'), '收到一次');
  assert('提示框上 dismiss 再来一遍，还是当自定义事件', customEventWorks(alert, 'dismiss'), '收到一次');
  assert('弹窗自己没有按钮的那个事件，当自定义事件', customEventWorks(alert, 'click'), '收到一次');

  // ===== Ownership edges: an alert holds its buttons and text fields =====
  //
  // After they are added and JS drops its references, reading them back from the alert after GC
  // must give the same wrappers (with what was attached to the wrappers still there)
  const keeper = UIAlertController.alertControllerWithTitle('持有边', { preferredStyle: 'alert' });
  (() => {
    const kept = UIAlertAction.actionWithTitle('留着', { style: 'default' });
    /** @type {any} */ (kept).probe = '挂在按钮包装上';
    keeper.addAction(kept);
    /** @type {any} */ (keeper.addTextField()).probe = '挂在输入框包装上';
  })();

  // ===== Three buttons left for real touches =====
  const row = new UIStackView();
  row.axis = 'horizontal';
  row.distribution = 'fillEqually';
  row.spacing = 8;
  row.translatesAutoresizingMaskIntoConstraints = false;
  host.addSubview(row);
  NSLayoutConstraint.activateConstraints([
    row.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
    row.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor, { constant: -16 }),
    row.topAnchor.constraintEqualToAnchor(host.topAnchor),
    row.bottomAnchor.constraintEqualToAnchor(host.bottomAnchor),
  ]);
  /**
   * @param {string} title
   * @param {() => void} onTap
   */
  const entry = (title, onTap) => {
    const button = UIButton.buttonWithType('system');
    button.setTitle(title, { forState: ['normal'] });
    button.backgroundColor = UIColor.systemOrangeColor;
    button.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
    button.layer.cornerRadius = 10;
    button.addEventListener('click', onTap);
    row.addArrangedSubview(button);
  };

  // After a button is tapped the system dismisses the alert itself. Then the edge "the presenting
  // page holds it" must be released by someone, or the dismissed alert is never collected. JS
  // cannot see that edge, only the result: register the alert, force a GC after the tap, and see
  // whether the alert's wrapper was collected
  const reclaimed = new FinalizationRegistry((/** @type {{ gone: boolean }} */ token) => {
    token.gone = true;
  });
  /**
   * @param {{ gone: boolean }} token
   * @param {string} what
   */
  const checkReclaimed = (token, what) => {
    collectGarbage().then((ran) => {
      console.log(!ran ? '  ! 真实触摸：GC 没跑到，' + what + '有没有被回收这一条未验证'
        : token.gone ? '  ✓ 真实触摸：' + what + '被系统关掉之后，它的包装被回收了'
          : '  ✗ 真实触摸：' + what + '被系统关掉之后，它的包装还没被回收');
    });
  };

  // A new one on every tap: an alert is thrown away after use, not reused
  entry('提示框', () => {
    const ask = UIAlertController.alertControllerWithTitle('改个名字', {
      message: '点一个按钮，终端里会打出是哪一个。',
      preferredStyle: 'alert',
    });
    const input = ask.addTextField();
    input.placeholder = '新名字';
    const token = { gone: false };
    reclaimed.register(ask, token);
    for (const [title, style] of /** @type {const} */ ([
      ['取消', 'cancel'], ['删除', 'destructive'], ['保存', 'default'],
    ])) {
      const action = UIAlertAction.actionWithTitle(title, { style });
      action.addEventListener('click', (e) => {
        console.log('  ✓ 真实触摸：点了「' + action.title + '」（' + action.style +
                    '），e.target 是这个按钮 = ' + (e.target === action) +
                    '，输入框里是 ' + JSON.stringify(input.text) +
                    '，这时 presentedViewController = ' + vc.presentedViewController);
        checkReclaimed(token, '提示框');
      });
      ask.addAction(action);
      if (style === 'default') ask.preferredAction = action;
    }
    vc.presentViewController(ask, { animated: true });
  });
  entry('底部菜单', () => {
    const menu = UIAlertController.alertControllerWithTitle('这张照片', {
      message: null,
      preferredStyle: 'actionSheet',
    });
    const token = { gone: false };
    reclaimed.register(menu, token);
    for (const [title, style] of /** @type {const} */ ([
      ['存到相册', 'default'], ['删除', 'destructive'], ['取消', 'cancel'],
    ])) {
      const action = UIAlertAction.actionWithTitle(title, { style });
      action.addEventListener('click', () => {
        console.log('  ✓ 真实触摸：底部菜单点了「' + action.title + '」');
        checkReclaimed(token, '底部菜单');
      });
      menu.addAction(action);
    }
    vc.presentViewController(menu, { animated: true });
  });
  entry('分享', () => {
    const panel = new UIActivityViewController(
      ['来自 Nacre 验收的一句话', new URL('https://example.com/')]);
    const token = { gone: false };
    reclaimed.register(panel, token);
    panel.addEventListener('complete', (e) => {
      const done = /** @type {UIActivityViewControllerCompletionEvent} */ (e);
      console.log('  ✓ 真实触摸：分享面板结束，completed = ' + done.completed +
                  '，activityType = ' + done.activityType +
                  '，activityError = ' + done.activityError);
      checkReclaimed(token, '分享面板');
    });
    vc.presentViewController(panel, { animated: true });
  });
  console.log('  ✓ 瀑布里多了「提示框 / 底部菜单 / 分享」三个按钮，点了之后看终端');

  // ===== Really present once, then dismiss by code =====
  //
  // This comes after the other steps' presentations: only one modal can be presenting at a time,
  // and on a collision the system rejects the later one. First wait 2.5 seconds (the modal step
  // presents at 600 milliseconds), then wait until nothing is being presented on the root page
  //
  // The moment this part is done is returned as a Promise: it occupies the root page's presentation
  // slot, and the steps queued after it wait for it to finish (see main.js)
  /** @type {() => void} */
  let finished = () => {};
  /** @type {Promise<void>} */
  const done = new Promise((resolve) => { finished = resolve; });
  setTimeout(async () => { try {
    for (let waited = 0; vc.presentedViewController !== null && waited < 5000; waited += 200) {
      await sleep(200);
    }
    if (vc.presentedViewController !== null) {
      console.log('  ! 根页面上一直有别的模态在呈现，弹窗的呈现这一组未验证');
      return;
    }

    // The one presented here has no text field: an alert with a text field brings up the keyboard
    // as soon as it appears, which would steal the focus of the text field card at the bottom
    const shownAlert = UIAlertController.alertControllerWithTitle('自动验收', {
      message: '这个提示框马上会被代码关掉。',
      preferredStyle: 'alert',
    });
    let fired = 0;
    const only = UIAlertAction.actionWithTitle('好', { style: 'default' });
    only.addEventListener('click', () => { fired++; });
    shownAlert.addAction(only);
    // Alerts and share sheets inherit the page's four appear/disappear events; these must actually
    // arrive, not just be subscribable
    /** @param {UIViewController} page */
    const watchAppearance = (page) => {
      /** @type {string[]} */
      const seen = [];
      for (const type of ['beforeappear', 'appear', 'beforedisappear', 'disappear']) {
        page.addEventListener(type, () => { seen.push(type); });
      }
      return seen;
    };
    /** @param {string[]} seen */
    const allFour = async (seen) => {
      for (let waited = 0; seen.length < 4 && waited < 2000; waited += 50) await sleep(50);
      return seen.join(',');
    };
    const APPEARANCE = 'beforeappear,appear,beforedisappear,disappear';
    // An argument that is not a page: throws a TypeError on the spot, leaving the page already
    // presented untouched (not V8's own error, not a fulfilled false that leaves a wrong ownership
    // edge behind)
    const presentError = (/** @type {any} */ arg) => {
      try {
        vc.presentViewController(arg);
        return '没抛';
      } catch (err) {
        return /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message;
      }
    };
    assert('presentViewController(null) 抛 TypeError', presentError(null),
           'TypeError: presentViewController: viewController must be a UIViewController; got null');
    assert('presentViewController(视图) 抛 TypeError', presentError(new UIView()),
           'TypeError: presentViewController: viewController must be a UIViewController; got UIView');
    const alertSeen = watchAppearance(shownAlert);
    assert('提示框：present 兑现', await vc.presentViewController(shownAlert, { animated: false }), true);
    assert('提示框呈现中：presentedViewController 是它',
           vc.presentedViewController === shownAlert, true);
    assert('呈现中传错参数：抛 TypeError', presentError(undefined).startsWith('TypeError: '), true);
    assert('呈现中传错参数：呈现的那一页没变', vc.presentedViewController === shownAlert, true);
    assert('提示框：dismiss 兑现', await shownAlert.dismissViewController({ animated: false }), true);
    assert('提示框关掉之后 presentedViewController 清了', vc.presentedViewController, null);
    assert('提示框：出现、消失四个事件按顺序都来', await allFour(alertSeen), APPEARANCE);
    assert('用代码关掉不算点了按钮：事件没有派发', fired, 0);

    const shownSheet = UIAlertController.alertControllerWithTitle('自动验收', {
      preferredStyle: 'actionSheet',
    });
    shownSheet.addAction(UIAlertAction.actionWithTitle('取消', { style: 'cancel' }));
    const sheetSeen = watchAppearance(shownSheet);
    assert('底部菜单：present 兑现', await vc.presentViewController(shownSheet, { animated: false }), true);
    assert('底部菜单呈现中：presentedViewController 是它',
           vc.presentedViewController === shownSheet, true);
    assert('底部菜单：dismiss 兑现', await shownSheet.dismissViewController({ animated: false }), true);
    assert('底部菜单关掉之后 presentedViewController 清了', vc.presentedViewController, null);
    assert('底部菜单：出现、消失四个事件按顺序都来', await allFour(sheetSeen), APPEARANCE);

    // The share sheet. There is no basis for whether the system calls the completion handler after
    // it is dismissed by code, so this check verifies the fields if it gets them, and reports
    // unverified if not
    const shownShare = new UIActivityViewController(['自动验收']);
    /** @type {UIActivityViewControllerCompletionEvent | null} */
    let completion = null;
    let completions = 0;
    shownShare.addEventListener('complete', (e) => {
      completions++;
      completion = /** @type {UIActivityViewControllerCompletionEvent} */ (e);
    });
    const shareSeen = watchAppearance(shownShare);
    assert('分享面板：present 兑现', await vc.presentViewController(shownShare, { animated: false }), true);
    assert('分享面板呈现中：presentedViewController 是它',
           vc.presentedViewController === shownShare, true);
    assert('分享面板：dismiss 兑现', await shownShare.dismissViewController({ animated: false }), true);
    assert('分享面板关掉之后 presentedViewController 清了', vc.presentedViewController, null);
    assert('分享面板：出现、消失四个事件按顺序都来', await allFour(shareSeen), APPEARANCE);
    for (let waited = 0; completion === null && waited < 3000; waited += 100) await sleep(100);
    const got = /** @type {UIActivityViewControllerCompletionEvent | null} */ (completion);
    if (got === null) {
      console.log('  ! 用代码关掉分享面板之后没等到 complete，事件带的数据这一条未验证（要真的点一次）');
    } else {
      assert('实测：用代码关掉也会派发 complete，只派发一次', completions, 1);
      assert('complete：target 是分享面板', got.target === shownShare, true);
      assert('complete：没有完成', got.completed, false);
      assert('complete：没有选任何动作', got.activityType, null);
      assert('complete：没有错误', got.activityError, null);
      assert('complete：是 UIActivityViewControllerCompletionEvent',
             got instanceof UIActivityViewControllerCompletionEvent, true);
    }

    // GC regression for the ownership edges
    const ran = await collectGarbage();
    if (!ran) {
      console.log('  ! GC 没跑到，弹窗的持有边这一条未验证');
    } else {
      assert('GC 之后：actions 里还是原来那个按钮的包装',
             /** @type {any} */ (keeper.actions[0]).probe, '挂在按钮包装上');
      assert('GC 之后：textFields 里还是原来那个输入框的包装',
             /** @type {any} */ (keeper.textFields[0]).probe, '挂在输入框包装上');
    }
  } finally { finished(); } }, 2500);
  return done;
}
