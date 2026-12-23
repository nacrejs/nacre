// UINavigationController: the page stack, navigation-level events, relationship properties.
//
// Two halves:
//   - The stack mechanics are checked with a navigation controller **not on screen**, so the UI
//     isn't disturbed
//   - The real multi-page demo wraps all the existing content as the first page, then navigates
//     from it with the user-side router in src/router.js

import { createRouter } from '../router.js';
import { makePage } from '../pages.js';
import { collectGarbage, customEventWorks, enumIgnored, ENUM_IGNORED, iosMajor } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepNavigation(ctx) {
  const { assert, vc, win } = ctx;

  console.log('--- UINavigationController ---');

  // ================= Part 1: stack mechanics (not on screen) =================
  const empty = new UINavigationController();
  assert('是 UIViewController 的子类', empty instanceof UIViewController, true);
  assert('空栈没有页面', empty.viewControllers.length, 0);
  assert('空栈没有栈顶', empty.topViewController, null);
  assert('默认导航条不藏', empty.isNavigationBarHidden, false);

  const home = new UIViewController();
  home.title = '首页';
  assert('title 读回来', home.title, '首页');
  assert('还没进栈时 navigationController 是 null', home.navigationController, null);

  const probe = new UINavigationController(home);
  assert('构造参数进了栈', probe.viewControllers.length, 1);
  assert('栈顶就是它', probe.topViewController === home, true);
  assert('包装身份一致', probe.viewControllers[0] === home, true);
  assert('visibleViewController 同栈顶', probe.visibleViewController === home, true);
  // On the ObjC side this is a weak back edge; the JS side turns it into a strong one
  assert('回边：页面能找回导航控制器', home.navigationController === probe, true);
  assert('parentViewController 也是它', home.parentViewController === probe, true);

  const detail = new UIViewController();
  detail.title = '详情';
  probe.pushViewController(detail, { animated: false });
  assert('push 之后栈深 2', probe.viewControllers.length, 2);
  assert('栈顶换成了详情', probe.topViewController === detail, true);
  assert('详情也能找回导航控制器', detail.navigationController === probe, true);

  const popped = probe.popViewController({ animated: false });
  assert('pop 返回被弹出的那一个', popped === detail, true);
  assert('pop 之后栈深 1', probe.viewControllers.length, 1);
  assert('弹出来的页面不再属于导航', detail.navigationController, null);
  assert('栈底弹不动，返回 null', probe.popViewController({ animated: false }), null);
  assert('栈还是 1 深', probe.viewControllers.length, 1);

  const a = new UIViewController();
  const b = new UIViewController();
  a.title = 'A';
  b.title = 'B';
  probe.pushViewController(a, { animated: false });
  probe.pushViewController(b, { animated: false });
  assert('连压两个，栈深 3', probe.viewControllers.length, 3);
  const batch = probe.popToRootViewController({ animated: false });
  assert('popToRoot 一次弹掉两个', batch.length, 2);
  assert('弹出的顺序是栈底在前', batch[0] === a && batch[1] === b, true);
  assert('只剩根页面', probe.topViewController === home, true);

  probe.setViewControllers([home, a, b], { animated: false });
  assert('整栈替换', probe.viewControllers.length, 3);
  const toA = probe.popToViewController(a, { animated: false });
  assert('弹到 A 在栈顶', probe.topViewController === a, true);
  assert('只弹掉了 B', toA.length === 1 && toA[0] === b, true);

  // The channel this step opened: a writable object-array property
  probe.viewControllers = [home, detail];
  assert('属性赋值也能换栈', probe.viewControllers.length, 2);
  assert('赋值后的栈顶', probe.topViewController === detail, true);
  probe.viewControllers = [home];
  assert('缩回一页', probe.viewControllers.length, 1);

  probe.isNavigationBarHidden = true;
  assert('藏起来了', probe.isNavigationBarHidden, true);
  probe.setNavigationBarHidden(false, { animated: false });
  assert('带动画地显回来', probe.isNavigationBarHidden, false);

  // ---- Invalid input must throw, not stay silent ----
  try {
    // @ts-expect-error not a UIViewController
    probe.pushViewController(UIColor.redColor, { animated: false });
    console.log('  ✗ 压一个颜色进去居然通过了');
  } catch (err) {
    console.log('  ✓ 压非 UIViewController 被拒:', err.message.slice(0, 44) + '…');
  }
  try {
    // @ts-expect-error same as above
    probe.viewControllers = [home, UIColor.redColor];
    console.log('  ✗ 栈里塞颜色居然通过了');
  } catch (err) {
    console.log('  ✓ 栈里塞非 UIViewController 被拒:', err.message.slice(0, 44) + '…');
  }
  assert('被拒之后栈没被改坏', probe.viewControllers.length, 1);
  // An unrecognized event name is not rejected; it's treated as a custom event (like EventTarget in
  // browsers)
  assert('导航控制器：不认识的事件名当自定义事件', customEventWorks(probe, 'not-a-real-event'), '收到一次');

  // ---- Things on the navigation bar (5b) ----
  console.log('  --- UIBarButtonItem / UINavigationItem ---');

  const save = new UIBarButtonItem({ title: '保存' });
  assert('是 UIBarItem 的子类', save instanceof UIBarItem, true);
  assert('不是 UIView', save instanceof UIView, false);
  assert('title 读回来', save.title, '保存');
  assert('默认样式', save.style, 'plain');
  assert('默认可用', save.isEnabled, true);
  assert('默认宽度 0', save.width, 0);

  // The second enum with an alias: done == prominent (prominent was introduced in iOS 26)
  if (iosMajor() >= 26) {
    save.style = 'done';
    assert('写 done 读回 prominent', save.style, 'prominent');
    save.style = 'prominent';
    assert('写 prominent 也读回 prominent', save.style, 'prominent');
  } else {
    save.style = 'done';
    assert('写 done 读回 done（iOS 26 以下无 prominent）', save.style, 'done');
    assert('写 prominent 在 iOS 26 以下不生效、值不变', enumIgnored(() => {
      save.style = 'prominent';
    }, () => save.style), ENUM_IGNORED);
    assert('被拒之后还是 done', save.style, 'done');
  }

  // systemItem can only be given at construction, so it's a class method
  const add = UIBarButtonItem.systemItem('add');
  assert('systemItem 给的是 UIBarButtonItem', add instanceof UIBarButtonItem, true);
  const space = UIBarButtonItem.flexibleSpace();
  assert('flexibleSpace 也是', space instanceof UIBarButtonItem, true);
  const fixed = UIBarButtonItem.fixedSpace(20);
  assert('fixedSpace 的宽度', fixed.width, 20);

  const custom = new UIBarButtonItem({ customView: new UILabel() });
  assert('customView 读回来是同一个包装', custom.customView instanceof UILabel, true);

  try {
    // @ts-expect-error no such system item
    UIBarButtonItem.systemItem('explode');
    console.log('  ✗ 不认识的 systemItem 居然通过了');
  } catch (err) {
    console.log('  ✓ 不认识的 systemItem 被拒:', err.message.slice(0, 44) + '…');
  }
  assert('废弃的样式：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error deprecated, not exposed
    save.style = 'bordered';
  }, () => save.style), ENUM_IGNORED);

  // navigationItem is created lazily by the VC itself
  const item = home.navigationItem;
  assert('navigationItem 不是 null', item instanceof UINavigationItem, true);
  assert('读两次是同一个包装', home.navigationItem === item, true);
  assert('不可构造', (() => {
    // @ts-expect-error can't be constructed: every VC comes with one
    try { new UINavigationItem(); return false; } catch { return true; }
  })(), true);
  // The relation between vc.title and navigationItem.title: measured, it's **one-way**
  assert('vc.title 透到了 navigationItem.title', item.title, '首页');
  item.title = '改过的首页';
  assert('实测：反过来不通，vc.title 不跟着变', home.title, '首页');
  assert('但 navigationItem 自己是新值（导航条显示的是它）',
         item.title, '改过的首页');
  item.title = null;
  assert('实测：清掉也不回落，就是 null', item.title, null);
  // The only way to restore it is to write vc.title again
  home.title = '首页';
  assert('再写 vc.title 又透下去了', item.title, '首页');

  item.subtitle = '副标题';
  assert('iOS 26 的副标题', item.subtitle, '副标题');
  item.subtitle = null;
  item.backButtonTitle = '返回';
  assert('返回按钮的字', item.backButtonTitle, '返回');
  assert('默认不藏返回按钮', item.hidesBackButton, false);

  // The left and right buttons go through the writable object-array channel this step opened
  item.rightBarButtonItems = [save, add];
  assert('右侧按钮进去了', item.rightBarButtonItems.length, 2);
  assert('包装身份一致', item.rightBarButtonItems[0] === save, true);
  item.leftBarButtonItems = [space];
  assert('左侧按钮也进去了', item.leftBarButtonItems.length, 1);
  item.rightBarButtonItems = [];
  item.leftBarButtonItems = [];
  assert('清空', item.rightBarButtonItems.length, 0);

  try {
    // @ts-expect-error not a UIBarButtonItem
    item.rightBarButtonItems = [UIColor.redColor];
    console.log('  ✗ 塞颜色进按钮栏居然通过了');
  } catch (err) {
    console.log('  ✓ 塞非 UIBarButtonItem 被拒:', err.message.slice(0, 46) + '…');
  }

  const titleLabel = new UILabel();
  titleLabel.text = '自定义标题';
  item.titleView = titleLabel;
  assert('titleView 读回同一个包装', item.titleView === titleLabel, true);
  item.titleView = null;
  assert('能清掉', item.titleView, null);

  // ---- The scene of the GC regression: drop the JS reference after push; the wrapper must stay
  // alive ----
  // The assertion is made in the ownership step, which has the "control group proves GC really ran"
  // setup.
  // This must finish synchronously: ownership is called synchronously right after
  (() => {
    const ghost = new UIViewController();
    ghost.title = '幽灵页';
    /** @type {any} */ (ghost).probe = '挂在包装上的 JS 状态';
    ghost.addEventListener('dismiss', () => {});
    probe.pushViewController(ghost, { animated: false });
  })();   // ← ghost goes out of scope; JS no longer references it
  ctx.nav = probe;

  // ================= Part 2: the multi-page demo =================
  //
  // All the existing acceptance content (color blocks, text, the scrolling list…) becomes the first
  // page as is, wrapped in a navigation controller. The first page hides the navigation bar, so the
  // layout of the dozen or so steps above doesn't move a pixel.
  // This pitfall stays as a regression. Right now vc is the window's root, and UIKit doesn't let it
  // also be someone else's child controller
  try {
    new UINavigationController(vc);
    console.log('  ✗ 把正当窗口根的 VC 塞进导航控制器居然通过了');
  } catch (err) {
    console.log('  ✓ 把正当窗口根的 VC 塞进导航控制器被拒:', err.message.slice(0, 52) + '…');
  }

  // The order matters: you **can't** just new UINavigationController(vc). vc is currently the
  // window's root, and UIKit throws UIViewControllerHierarchyInconsistency: "adding a root view
  // controller as a child of view controller".
  // First let an empty navigation controller take over the window, so vc is no longer the root,
  // then push it in.
  // (Both steps finish in the same JS turn, so no blank frame is rendered in between)
  const nav = new UINavigationController();
  nav.isNavigationBarHidden = true;
  win.rootViewController = nav;
  nav.pushViewController(vc, { animated: false });
  assert('窗口的根换成了导航控制器', win.rootViewController === nav, true);
  assert('原来那个根页面成了第一页', nav.topViewController === vc, true);
  assert('第一页也能找回导航控制器', vc.navigationController === nav, true);

  // Hide the navigation bar on the first page and show it on the others: done with beforeshow,
  // exactly the event this step adds
  nav.addEventListener('beforeshow', (e) => {
    const page = /** @type {any} */ (e).viewController;
    nav.setNavigationBarHidden(page === vc, { animated: true });
  });

  // Whether pages that left the navigation stack, and the buttons on them, were collected. Every
  // button has a listener that nobody removes: exactly the kind of object that used to stay around
  // forever. Only labels are stored here, not the objects
  /** @type {Map<number, string>} */
  const alive = new Map();
  let nextTracked = 0;
  const pageRegistry = new FinalizationRegistry((/** @type {number} */ id) => { alive.delete(id); });
  /**
   * @param {UIViewController} page
   * @param {string} path
   */
  const track = (page, path) => {
    /** @param {object} target @param {string} label */
    const add = (target, label) => {
      const id = nextTracked++;
      alive.set(id, label);
      pageRegistry.register(target, id);
    };
    add(page, path + ' 的页面');
    for (const column of page.view.subviews) {
      for (const child of column.subviews) {
        if (child instanceof UIButton) add(child, path + ' 的按钮');
      }
    }
    return page;
  };

  /** @type {ReturnType<typeof createRouter>} */
  let router;
  router = createRouter(nav, {
    '/': () => vc,
    '/list': () => track(makePage({
      title: '列表',
      color: UIColor.systemIndigoColor,
      heading: '这是第二页\n（列表）',
      rightButton: ['完成', () => router.home()],
      buttons: [
        ['打开 #1', () => router.push('/detail/1')],
        ['打开 #2', () => router.push('/detail/2')],
        ['回首页', () => router.home()],
      ],
    }), '/list'),
    '/detail/:id': (params) => track(makePage({
      title: '详情 ' + params.id,
      color: UIColor.systemPinkColor,
      heading: '这是第三页\n详情 #' + params.id,
      rightButton: ['下一个', () => router.push('/detail/' + (Number(params.id) + 1))],
      buttons: [
        ['返回上一页', () => router.back()],
        ['回首页', () => router.home()],
      ],
    }), '/detail/' + params.id),
  }, '/');

  let lastDepth = 1;
  router.onChange((path, depth) => {
    console.log('  ✓ 路由变了 → ' + path + '（栈深 ' + depth + '）');
    const shrank = depth < lastDepth;
    lastDepth = depth;
    if (!shrank) return;
    // The stack got shallower: force a GC and see whether the departed ones were collected
    collectGarbage().then((ran) => {
      if (!ran) {
        console.log('  ! 真实触摸：GC 没跑到，页面有没有被回收这一条未验证');
      } else if (router.depth !== 1) {
        console.log('  实测：栈深 ' + router.depth + '，还活着的页面和按钮有 ' + alive.size + ' 个');
      } else if (alive.size === 0) {
        console.log('  ✓ 真实触摸：回到首页之后，离开导航栈的页面和按钮全部被回收（共登记过 ' +
                    nextTracked + ' 个）');
      } else {
        console.log('  ✗ 真实触摸：回到首页了，还有 ' + alive.size + ' 个没被回收：' +
                    [...new Set(alive.values())].join('、'));
      }
    });
  });

  // The entry buttons on the first page. The top-right area is empty: the color block occupies x
  // 40-240 / y 120-290, the title is around y 75, and the scrolling list starts at y 376
  const enter = UIButton.buttonWithType('system');
  enter.setTitle('进入路由 →', { forState: ['normal'] });
  enter.backgroundColor = UIColor.systemIndigoColor;
  enter.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  enter.layer.cornerRadius = 10;
  enter.frame = new CGRect(16, 0, 150, 44);
  enter.addEventListener('click', () => router.push('/list'));
  ctx.section('UINavigationController：页面栈（点它进去，左滑返回）', 44).addSubview(enter);

  // ---- A few checks of the router itself; no need to wait for the screen ----
  assert('router 一开始在根上', router.path, '/');
  assert('router 的栈深和原生一致', router.depth, nav.viewControllers.length);
  try {
    router.push('/nope');
    console.log('  ✗ 没登记的路径居然能跳');
  } catch (err) {
    console.log('  ✓ 没登记的路径被拒:', err.message);
  }

  console.log('  ✓ 多页面已上屏：第一页的「进入路由 →」，进去能点、能左滑返回');
}
