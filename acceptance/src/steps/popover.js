// Where things pop up: UIPopoverPresentationController (and its empty base class
// UIPresentationController), and popoverPresentationController on UIViewController.
//
// Since iOS 26, on the iPhone the action sheet (UIAlertController's actionSheet) and the share
// sheet are both presented as popovers: with a source they're anchored next to it, without one
// they're in the middle of the screen (measured on a real device). This step checks three layers:
//   1. What needs no presentation: which pages have this object, the defaults of the eight members,
//      reading and writing, what happens with invalid values
//   2. What needs a presentation: really pop it up, measure the menu's position in the window, then
//      close it in code
//   3. What only real touches can check (a menu on a source has no cancel button; whether the
//      button's click comes when the menu is closed by tapping outside it): two buttons are left
//      for a person to tap

import { collectGarbage, enumIgnored, ENUM_IGNORED, iosMajor } from '../support.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The four edges and the center lines of a frame.
 *
 * @param {CGRect} r
 */
const edges = (r) => ({
  minX: r.x, minY: r.y, maxX: r.x + r.width, maxY: r.y + r.height,
  midX: r.x + r.width / 2, midY: r.y + r.height / 2,
});

/** @param {import("../main.js").StepContext} ctx */
export function stepPopover(ctx) {
  const { assert, vc, win } = ctx;

  console.log('--- 弹出的位置（popoverPresentationController）---');
  const host = ctx.section('从按钮弹出的菜单（点这些按钮，再点菜单外面）', 44);

  /**
   * Asserts that a piece of code throws a TypeError, and that the error message contains the given
   * text.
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

  /**
   * Creates an action sheet with two ordinary buttons and a cancel button.
   *
   * @param {string} title
   */
  const makeSheet = (title) => {
    const sheet = UIAlertController.alertControllerWithTitle(title, { preferredStyle: 'actionSheet' });
    sheet.addAction(UIAlertAction.actionWithTitle('编辑', { style: 'default' }));
    sheet.addAction(UIAlertAction.actionWithTitle('删除', { style: 'destructive' }));
    sheet.addAction(UIAlertAction.actionWithTitle('取消', { style: 'cancel' }));
    return sheet;
  };

  // ===== Neither class can be new'd =====

  rejects('UIPopoverPresentationController 不能 new',
          // @ts-expect-error the constructor isn't public
          () => new UIPopoverPresentationController(),
          'UIPopoverPresentationController');
  rejects('UIPresentationController 不能 new',
          // @ts-expect-error the constructor isn't public
          () => new UIPresentationController(),
          'UIPresentationController');

  // ===== Which pages have this object =====

  const sheet = makeSheet('属性');
  const sheetPopover = sheet.popoverPresentationController;
  const page = new UIViewController();
  assert('普通页面：是 null', page.popoverPresentationController, null);
  page.modalPresentationStyle = 'popover';
  const pagePopover = page.popoverPresentationController;
  assert('普通页面设成 popover 之后：有了',
         pagePopover instanceof UIPopoverPresentationController, true);

  const isIOS26 = iosMajor() >= 26;
  if (isIOS26) {
    assert('底部菜单：有 popoverPresentationController',
           sheetPopover instanceof UIPopoverPresentationController, true);
    assert('它也是 UIPresentationController', sheetPopover instanceof UIPresentationController, true);
    assert('它也是 NSObject', sheetPopover instanceof NSObject, true);
    assert('读两次是同一个包装', sheet.popoverPresentationController === sheetPopover, true);
  } else {
    assert('iOS 26 以下 iPhone 底部菜单：popoverPresentationController 是 null',
           sheetPopover, null);
  }

  const popover = isIOS26 ? sheetPopover : pagePopover;
  if (popover === null) {
    console.log('  ✗ popoverPresentationController 是 null，后面的属性断言跳过');
    return Promise.resolve();
  }

  const alert = UIAlertController.alertControllerWithTitle('提示框', { preferredStyle: 'alert' });
  assert('提示框：popoverPresentationController 是 null', alert.popoverPresentationController, null);

  const share = new UIActivityViewController(['弹出的位置']);
  const sharePopover = share.popoverPresentationController;
  if (isIOS26) {
    assert('分享面板：有 popoverPresentationController',
           sharePopover instanceof UIPopoverPresentationController, true);
  }

  rejects('popoverPresentationController 只读',
          // @ts-expect-error read-only property
          () => { (isIOS26 ? sheet : page).popoverPresentationController = null; },
          'popoverPresentationController');

  // ===== Defaults (measured on a real device) =====

  assert('默认：sourceView 是 null', popover.sourceView, null);
  assert('默认：sourceRect 是 null', popover.sourceRect, null);
  assert('默认：sourceItem 是 null', popover.sourceItem, null);
  assert('默认：箭头四个方向都允许', popover.permittedArrowDirections.join(','), 'up,down,left,right');
  if (isIOS26) {
    assert('默认：底部菜单不许盖住来源', popover.canOverlapSourceViewRect, false);
    assert('默认：分享面板许盖住来源',
           sharePopover !== null && sharePopover.canOverlapSourceViewRect, true);
  }
  assert('默认：passthroughViews 是空数组',
         Array.isArray(popover.passthroughViews) && popover.passthroughViews.length, 0);
  assert('默认：backgroundColor 是 null', popover.backgroundColor, null);
  assert('默认：popoverLayoutMargins 是 UIEdgeInsets',
         popover.popoverLayoutMargins instanceof UIEdgeInsets, true);
  console.log('  实测：popoverLayoutMargins 的默认值 = ' + popover.popoverLayoutMargins);

  // ===== sourceView =====

  const button = UIButton.buttonWithType('system');
  popover.sourceView = button;
  assert('sourceView 写得进去，读回同一个包装', popover.sourceView === button, true);
  popover.sourceView = null;
  assert('sourceView 写 null：清掉', popover.sourceView, null);
  rejects('sourceView 给的不是视图（字符串）',
          // @ts-expect-error requires a UIView or null
          () => { popover.sourceView = '按钮'; },
          'sourceView');
  rejects('sourceView 给的不是视图（导航条按钮）',
          // @ts-expect-error a navigation bar button goes in sourceItem
          () => { popover.sourceView = new UIBarButtonItem({ title: '更多' }); },
          'sourceView');
  assert('被拒之后还是 null', popover.sourceView, null);

  // ===== sourceRect =====

  popover.sourceRect = new CGRect(10, 20, 30, 40);
  const rect = popover.sourceRect;
  assert('sourceRect 读出来是 CGRect', rect instanceof CGRect, true);
  assert('sourceRect 写得进去', rect === null ? null : [rect.x, rect.y, rect.width, rect.height].join(','),
         '10,20,30,40');
  popover.sourceRect = { x: 1, y: 2, width: 3, height: 4 };
  assert('sourceRect 收普通对象', popover.sourceRect === null ? null : popover.sourceRect.width, 3);
  popover.sourceRect = null;
  assert('sourceRect 写 null：回到整个 sourceView', popover.sourceRect, null);
  rejects('sourceRect 缺字段',
          // @ts-expect-error y, width and height missing
          () => { popover.sourceRect = { x: 1 }; },
          'sourceRect');
  rejects('sourceRect 给字符串',
          // @ts-expect-error requires a CGRect or null
          () => { popover.sourceRect = '10,20,30,40'; },
          'sourceRect');
  assert('被拒之后还是 null', popover.sourceRect, null);

  // ===== sourceItem =====

  const barItem = new UIBarButtonItem({ title: '更多' });
  popover.sourceItem = barItem;
  assert('sourceItem 收导航条按钮，读回同一个包装', popover.sourceItem === barItem, true);
  const tabItem = new UITabBarItem({ title: '首页' });
  popover.sourceItem = tabItem;
  assert('sourceItem 收标签栏的项', popover.sourceItem === tabItem, true);
  popover.sourceItem = button;
  assert('sourceItem 收视图', popover.sourceItem === button, true);
  const guide = new UILayoutGuide();
  popover.sourceItem = guide;
  assert('sourceItem 收布局参考线', popover.sourceItem === guide, true);
  popover.sourceItem = null;
  assert('sourceItem 写 null：清掉', popover.sourceItem, null);
  rejects('sourceItem 给的不是那四种（颜色）',
          // @ts-expect-error requires UIBarButtonItem, UITabBarItem, UIView, UILayoutGuide or null
          () => { popover.sourceItem = UIColor.redColor; },
          'sourceItem');
  rejects('sourceItem 给字符串',
          // @ts-expect-error same as above
          () => { popover.sourceItem = '更多'; },
          'sourceItem');
  assert('被拒之后还是 null', popover.sourceItem, null);

  // How the system handles both sources being written is measured and recorded, not asserted
  popover.sourceView = button;
  popover.sourceItem = barItem;
  console.log('  实测：先写 sourceView 再写 sourceItem 之后，sourceView = ' +
              (popover.sourceView === button ? '还是那个按钮' : String(popover.sourceView)) +
              '，sourceItem = ' + (popover.sourceItem === barItem ? '那个导航条按钮' : String(popover.sourceItem)));
  popover.sourceView = null;
  popover.sourceItem = null;

  // ===== permittedArrowDirections =====
  //
  // Test with a newly created menu: the one above had sourceView written and then a navigation bar
  // button written as sourceItem, so the system has already locked its arrow directions to empty
  // (see the measurements below)

  const arrowHolder = new UIViewController();
  arrowHolder.modalPresentationStyle = 'popover';
  const arrows = (isIOS26 ? makeSheet('箭头') : arrowHolder).popoverPresentationController;
  if (arrows === null) {
    console.log('  ✗ 新建的底部菜单没有 popoverPresentationController，箭头方向这一组跳过');
  } else {
    arrows.permittedArrowDirections = ['up'];
    assert('箭头方向：只给 up', arrows.permittedArrowDirections.join(','), 'up');
    arrows.permittedArrowDirections = ['right', 'down'];
    assert('箭头方向：读出来按固定顺序', arrows.permittedArrowDirections.join(','), 'down,right');
    arrows.permittedArrowDirections = [];
    assert('箭头方向：空数组是不要箭头', arrows.permittedArrowDirections.length, 0);
    arrows.permittedArrowDirections = ['up', 'down', 'left', 'right'];
    assert('箭头方向：写回四个', arrows.permittedArrowDirections.join(','), 'up,down,left,right');
    assert('箭头方向：不认识的名字，不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such direction
      arrows.permittedArrowDirections = ['up', 'sideways'];
    }, () => arrows.permittedArrowDirections), ENUM_IGNORED);
    assert('箭头方向：any 不是一个名字（四个写全就是它）', enumIgnored(() => {
      // @ts-expect-error there is no any
      arrows.permittedArrowDirections = ['any'];
    }, () => arrows.permittedArrowDirections), ENUM_IGNORED);
    rejects('箭头方向给的不是数组',
            // @ts-expect-error requires an array
            () => { arrows.permittedArrowDirections = 'up'; },
            'permittedArrowDirections');
  }

  // Measured (iOS 27.2.1): when a navigation bar button is written into sourceItem, the system may
  // change the arrow directions to 0, after which clearing the source and writing directions again
  // has no effect. It happens when the button is in a navigation bar on screen (tested in the real
  // presentation section below), or when sourceView already has a value at the time it's written;
  // it doesn't when the button isn't in a navigation bar and sourceView wasn't written. Tab bar
  // items, layout guides and views never do this
  const loose = makeSheet('没放进导航条的按钮').popoverPresentationController;
  if (loose !== null) {
    loose.sourceItem = new UIBarButtonItem({ title: '更多' });
    assert('实测：没放进导航条的按钮写进 sourceItem，箭头方向不变', loose.permittedArrowDirections.length, 4);
  }
  const pinned = makeSheet('先有 sourceView').popoverPresentationController;
  if (pinned !== null) {
    pinned.sourceView = UIButton.buttonWithType('system');
    pinned.sourceItem = new UIBarButtonItem({ title: '更多' });
    assert('实测：先写了 sourceView 再写导航条按钮，箭头方向变成空数组',
           pinned.permittedArrowDirections.length, 0);
    pinned.sourceView = null;
    pinned.sourceItem = null;
    pinned.permittedArrowDirections = ['up'];
    assert('实测：之后清掉来源、再写箭头方向也不生效', pinned.permittedArrowDirections.length, 0);
  }

  // ===== canOverlapSourceViewRect =====

  popover.canOverlapSourceViewRect = true;
  assert('canOverlapSourceViewRect 写得进去', popover.canOverlapSourceViewRect, true);
  // @ts-expect-error the type is boolean; at runtime it's converted per Web IDL
  popover.canOverlapSourceViewRect = 0;
  assert('canOverlapSourceViewRect = 0 转成 false', popover.canOverlapSourceViewRect, false);

  // ===== passthroughViews =====

  const left = new UIView();
  const right = new UIView();
  popover.passthroughViews = [left, right];
  const through = popover.passthroughViews;
  assert('passthroughViews 写得进去，顺序不变、包装不变',
         through.length === 2 && through[0] === left && through[1] === right, true);
  popover.passthroughViews = [];
  assert('passthroughViews 写空数组', popover.passthroughViews.length, 0);
  popover.passthroughViews = [left];
  popover.passthroughViews = null;
  assert('passthroughViews 写 null：和空数组一样', popover.passthroughViews.length, 0);
  rejects('passthroughViews 里有不是视图的',
          // @ts-expect-error requires an array of views
          () => { popover.passthroughViews = [left, UIColor.redColor]; },
          'passthroughViews');
  rejects('passthroughViews 给的不是数组',
          // @ts-expect-error requires an array or null
          () => { popover.passthroughViews = left; },
          'passthroughViews');
  assert('被拒之后还是空的', popover.passthroughViews.length, 0);

  // ===== backgroundColor =====

  popover.backgroundColor = UIColor.redColor;
  assert('backgroundColor 写得进去，读回同一个 UIColor', popover.backgroundColor === UIColor.redColor, true);
  popover.backgroundColor = UIColor.systemIndigoColor;
  assert('backgroundColor 写系统颜色', popover.backgroundColor === UIColor.systemIndigoColor, true);
  rejects('非 UIColor：抛 TypeError',
          // @ts-expect-error colors are UIColor
          () => { popover.backgroundColor = '#ff0000'; },
          'UIPopoverPresentationController.backgroundColor needs a UIColor or null');
  assert('抛错后保留旧值', popover.backgroundColor === UIColor.systemIndigoColor, true);
  rejects('颜色给数字：抛 TypeError',
          // @ts-expect-error colors are UIColor
          () => { popover.backgroundColor = 5; },
          'UIPopoverPresentationController.backgroundColor needs a UIColor or null');
  assert('抛错后保留旧值（数字）', popover.backgroundColor === UIColor.systemIndigoColor, true);
  popover.backgroundColor = null;
  assert('backgroundColor 写 null：回到系统的底色', popover.backgroundColor, null);

  // ===== popoverLayoutMargins =====

  const margins = popover.popoverLayoutMargins;
  popover.popoverLayoutMargins = new UIEdgeInsets(10, 20, 30, 40);
  const m = popover.popoverLayoutMargins;
  assert('popoverLayoutMargins 写得进去', [m.top, m.left, m.bottom, m.right].join(','), '10,20,30,40');
  popover.popoverLayoutMargins = { top: 1, left: 2, bottom: 3, right: 4 };
  assert('popoverLayoutMargins 收普通对象', popover.popoverLayoutMargins.right, 4);
  rejects('popoverLayoutMargins 缺字段',
          // @ts-expect-error left, bottom and right missing
          () => { popover.popoverLayoutMargins = { top: 1 }; },
          'popoverLayoutMargins');
  popover.popoverLayoutMargins = margins;

  if (!isIOS26) {
    console.log('  ! iOS 26 以下 iPhone 的底部菜单与分享面板不以 popover 弹出，持有边与位置测量未验证');
    return Promise.resolve();
  }

  // ===== The share sheet only honors sources near the top or bottom edge of the screen (measured)
  // =====
  //
  // The sources are placed in the window so their positions mean something: one in the middle, one
  // against the bottom of the safe area
  const bounds = win.bounds;
  const safe = win.safeAreaInsets;
  const middle = UIButton.buttonWithType('system');
  middle.frame = new CGRect(bounds.width / 2 - 30, bounds.height / 2 - 17, 60, 34);
  const bottom = UIButton.buttonWithType('system');
  bottom.frame = new CGRect(bounds.width - 100, bounds.height - safe.bottom - 10 - 34, 80, 34);
  win.addSubview(middle);
  win.addSubview(bottom);
  if (sharePopover !== null) {
    sharePopover.sourceView = middle;
    assert('实测：分享面板丢掉屏幕中间的来源，读回 null', sharePopover.sourceView, null);
    sharePopover.sourceView = bottom;
    assert('实测：贴着底边的来源，分享面板留着', sharePopover.sourceView === bottom, true);
    sharePopover.sourceView = null;
    sharePopover.sourceItem = barItem;
    console.log('  实测：分享面板的 sourceItem 写一个不在导航条上的按钮，读回 ' +
                (sharePopover.sourceItem === barItem ? '那个按钮' : String(sharePopover.sourceItem)));
    sharePopover.sourceItem = null;
  }
  middle.removeFromSuperview();
  bottom.removeFromSuperview();

  // ===== The ownership edge =====
  //
  // After it's added the JS side drops the reference; after GC, reading it back must give the
  // original wrapper
  const keeper = makeSheet('持有边');
  (() => {
    const kept = keeper.popoverPresentationController;
    if (kept === null) return;
    /** @type {any} */ (kept).probe = '挂在控制器包装上';
    const view = new UIView();
    /** @type {any} */ (view).probe = '挂在 sourceView 包装上';
    kept.sourceView = view;
    const item = new UIBarButtonItem({ title: '留着' });
    /** @type {any} */ (item).probe = '挂在 sourceItem 包装上';
    kept.sourceItem = item;
    const pass = new UIView();
    /** @type {any} */ (pass).probe = '挂在 passthroughViews 包装上';
    kept.passthroughViews = [pass];
  })();

  // ===== Two buttons left for real touches =====
  //
  // A menu on a source shows no cancel button; the user closes it by tapping outside the menu.
  // Whether the cancel button's click comes then, and whether any event comes when there is no
  // cancel button, only a person tapping can tell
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
  const reclaimed = new FinalizationRegistry((/** @type {{ gone: boolean }} */ token) => {
    token.gone = true;
  });
  /**
   * @param {string} title
   * @param {boolean} withCancel
   */
  const entry = (title, withCancel) => {
    const trigger = UIButton.buttonWithType('system');
    trigger.setTitle(title, { forState: ['normal'] });
    trigger.backgroundColor = UIColor.systemIndigoColor;
    trigger.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
    trigger.layer.cornerRadius = 10;
    trigger.addEventListener('click', () => {
      const menu = UIAlertController.alertControllerWithTitle('点菜单外面关掉它', {
        preferredStyle: 'actionSheet',
      });
      const token = { gone: false };
      reclaimed.register(menu, token);
      /** @type {[string, UIAlertActionStyle][]} */
      const actions = [['编辑', 'default'], ['删除', 'destructive']];
      if (withCancel) actions.push(['取消', 'cancel']);
      for (const [label, style] of actions) {
        const action = UIAlertAction.actionWithTitle(label, { style });
        action.addEventListener('click', () => {
          console.log('  ✓ 真实触摸（' + title + '）：click 来自「' + action.title + '」（' + action.style + '）');
          collectGarbage().then((ran) => {
            console.log(!ran ? '  ! 真实触摸：GC 没跑到，菜单有没有被回收这一条未验证'
              : token.gone ? '  ✓ 真实触摸：菜单关掉之后，它的包装被回收了'
                : '  ✗ 真实触摸：菜单关掉之后，它的包装还没被回收');
          });
        });
        menu.addAction(action);
      }
      const where = menu.popoverPresentationController;
      if (where !== null) where.sourceView = trigger;
      vc.presentViewController(menu, { animated: true }).then(() => {
        // Once the menu is gone, take a look every 3 seconds: if no event at all came when it was
        // closed by tapping outside, this is the only way to know
        const watch = setInterval(() => {
          if (vc.presentedViewController === menu) return;
          clearInterval(watch);
          setTimeout(() => {
            console.log('  真实触摸（' + title + '）：菜单已经关了。上面没有 click 那一行，说明点外面关掉时没有任何按钮的事件');
          }, 3000);
        }, 200);
      });
    });
    row.addArrangedSubview(trigger);
  };
  entry('有取消按钮', true);
  entry('没有取消按钮', false);
  console.log('  ✓ 瀑布里多了「有取消按钮 / 没有取消按钮」两个按钮：点了之后再点菜单外面，看终端');

  // ===== Really presenting: measuring the menu's position in the window =====
  //
  // Runs after the alert step's presentation: only one modal can be presenting at a time. The
  // moment this section finishes is returned as a Promise, and the steps after it wait for it
  /** @type {() => void} */
  let finished = () => {};
  /** @type {Promise<void>} */
  const done = new Promise((resolve) => { finished = resolve; });
  setTimeout(async () => {
    /** @type {UIButton | null} */
    let anchor = null;
    try {
      for (let waited = 0; vc.presentedViewController !== null && waited < 5000; waited += 200) {
        await sleep(200);
      }
      if (vc.presentedViewController !== null) {
        console.log('  ! 根页面上一直有别的模态在呈现，弹出位置这一组未验证');
        return;
      }

      // The source: a button added directly to the window, in the middle, so its position doesn't
      // depend on where things are scrolled
      anchor = UIButton.buttonWithType('system');
      anchor.setTitle('来源', { forState: ['normal'] });
      anchor.frame = new CGRect(bounds.width / 2 - 30, bounds.height / 2 - 17, 60, 34);
      win.addSubview(anchor);
      const a = edges(anchor.frame);
      const safeMidY = safe.top + (bounds.height - safe.top - safe.bottom) / 2;

      /**
       * Pops it up, waits for it to settle, measures the menu's frame in the window, then closes
       * it.
       *
       * By default it pops up animated, as in an App: measured, whether it's animated changes which
       * side of the button the system puts the menu on (above when animated, below when not).
       *
       * @param {string} label
       * @param {(where: UIPopoverPresentationController) => void} configure
       * @param {boolean} [animated]
       */
      const measure = async (label, configure, animated = true) => {
        const menu = makeSheet(label);
        const where = menu.popoverPresentationController;
        if (where === null) throw new Error('底部菜单没有 popoverPresentationController');
        configure(where);
        const shown = await vc.presentViewController(menu, { animated });
        assert(label + '：present 兑现', shown, true);
        await sleep(400);
        const frame = edges(menu.view.convertRect(menu.view.bounds, { toView: null }));
        const sourceDuring = where.sourceView;
        await menu.dismissViewController({ animated: false });
        return { frame, sourceDuring };
      };

      const centered = await measure('没给来源', () => {});
      assert('没给来源：菜单在窗口水平正中', Math.abs(centered.frame.midX - bounds.width / 2) < 1, true);
      assert('没给来源：菜单在安全区域竖直正中', Math.abs(centered.frame.midY - safeMidY) < 2, true);

      const anchored = await measure('给了 sourceView', (where) => { where.sourceView = anchor; });
      const above = a.minY - anchored.frame.maxY;
      assert('给了 sourceView：菜单在按钮正上方，中间隔着箭头（0～20 pt）', above >= 0 && above <= 20, true);
      assert('给了 sourceView：菜单和按钮水平居中对齐', Math.abs(anchored.frame.midX - a.midX) < 1, true);
      assert('呈现中 sourceView 还是那个按钮', anchored.sourceDuring === anchor, true);
      console.log('  实测：按钮 ' + JSON.stringify(a) + '，菜单 ' + JSON.stringify(anchored.frame));

      const still = await measure('不带动画', (where) => { where.sourceView = anchor; }, false);
      // Without animation UIKit picks above or below itself: below when this step runs alone, above
      // when it runs together with the web page step (measured), so only assert that the menu is
      // against the button, and log which side
      const under = still.frame.minY - a.maxY;
      const over = a.minY - still.frame.maxY;
      console.log('  实测：不带动画弹出，菜单在按钮' + (under >= 0 ? '下面' : '上面') + ' ' + JSON.stringify(still.frame));
      assert('不带动画弹出，菜单贴着按钮（上面或下面，0～20 pt）',
             (under >= 0 && under <= 20) || (over >= 0 && over <= 20), true);

      const below = await measure('只许箭头朝上', (where) => {
        where.sourceView = anchor;
        where.permittedArrowDirections = ['up'];
      });
      const gap = below.frame.minY - a.maxY;
      assert('只许箭头朝上：菜单到了按钮下面（0～20 pt）', gap >= 0 && gap <= 20, true);

      const covering = await measure('不要箭头', (where) => {
        where.sourceView = anchor;
        where.permittedArrowDirections = [];
      });
      const overlaps = covering.frame.minY < a.maxY && covering.frame.maxY > a.minY &&
                       covering.frame.minX < a.maxX && covering.frame.maxX > a.minX;
      assert('不要箭头：菜单盖在按钮上', overlaps, true);

      const pointed = await measure('sourceView 加 sourceRect', (where) => {
        where.sourceView = win;
        where.sourceRect = new CGRect(a.midX - 5, a.minY, 10, 10);
      });
      const toRect = a.minY - pointed.frame.maxY;
      assert('sourceView 加 sourceRect：菜单指着那个小方块（0～20 pt）', toRect >= 0 && toRect <= 20, true);

      // A navigation bar button: put it in a navigation controller that's really presented, so the
      // button is in a navigation bar on screen
      const barPage = new UIViewController();
      const more = new UIBarButtonItem({ title: '更多' });
      barPage.navigationItem.rightBarButtonItems = [more];
      const barNav = new UINavigationController(barPage);
      await vc.presentViewController(barNav, { animated: false });
      await sleep(400);
      const onBar = makeSheet('导航条上的按钮').popoverPresentationController;
      if (onBar !== null) {
        onBar.sourceItem = more;
        assert('实测：导航条上的按钮写进 sourceItem，箭头方向变成空数组',
               onBar.permittedArrowDirections.length, 0);
        onBar.sourceItem = null;
        onBar.permittedArrowDirections = ['up'];
        assert('实测：之后清掉 sourceItem、再写箭头方向也不生效', onBar.permittedArrowDirections.length, 0);
      }
      await barNav.dismissViewController({ animated: false });

      // GC regression for the ownership edge
      const ran = await collectGarbage();
      const kept = keeper.popoverPresentationController;
      if (!ran) {
        console.log('  ! GC 没跑到，持有边这一组未验证');
      } else if (kept === null) {
        console.log('  ✗ GC 之后底部菜单的 popoverPresentationController 成了 null');
      } else {
        assert('GC 之后：控制器还是原来那个包装', /** @type {any} */ (kept).probe, '挂在控制器包装上');
        assert('GC 之后：sourceView 还是原来那个包装',
               /** @type {any} */ (kept.sourceView)?.probe, '挂在 sourceView 包装上');
        assert('GC 之后：sourceItem 还是原来那个包装',
               /** @type {any} */ (kept.sourceItem)?.probe, '挂在 sourceItem 包装上');
        assert('GC 之后：passthroughViews 里还是原来那个包装',
               /** @type {any} */ (kept.passthroughViews[0])?.probe, '挂在 passthroughViews 包装上');
      }
    } catch (err) {
      console.log('  ✗ 弹出位置这一组中途抛了：' + (err instanceof Error ? err.message : String(err)));
    } finally {
      if (anchor !== null) anchor.removeFromSuperview();
      finished();
    }
  }, 500);
  return done;
}
