// Container view controllers: the parent/child controller group, and UITabBarController.

import { collectGarbage, customEventWorks, enumIgnored, ENUM_IGNORED, iosMajor } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepContainers(ctx) {
  const { assert } = ctx;
  /**
   * Calls run and gives the name and message of the thrown error; '没抛' if nothing was thrown
   * @param {() => void} run
   */
  const thrown = (run) => {
    try { run(); return '没抛'; }
    catch (err) { return /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message; }
  };

  // ===== Parent and child controllers =====
  console.log('--- 父子控制器 ---');
  const parent = new UIViewController();
  const child = new UIViewController();
  assert('一开始没有子控制器', parent.childViewControllers.length, 0);
  assert('一开始没有父控制器', child.parentViewController, null);

  parent.addChildViewController(child);
  parent.view.addSubview(child.view);
  child.didMoveToParentViewController(parent);
  assert('加进去之后 childViewControllers 有一个', parent.childViewControllers.length, 1);
  assert('读回来就是那个对象', parent.childViewControllers[0] === child, true);
  assert('child.parentViewController 是它', child.parentViewController === parent, true);

  // Adding one that already has a parent to another: UIKit removes it from the old one first
  const other = new UIViewController();
  other.addChildViewController(child);
  assert('换了父控制器：原来那边没有了', parent.childViewControllers.length, 0);
  assert('换了父控制器：新的那边有了', other.childViewControllers[0] === child, true);

  child.willMoveToParentViewController(null);
  child.view.removeFromSuperview();
  child.removeFromParentViewController();
  assert('移除之后 childViewControllers 空了', other.childViewControllers.length, 0);
  assert('移除之后没有父控制器', child.parentViewController, null);
  assert('没有父控制器时再移除一次不出错', thrown(() => child.removeFromParentViewController()), '没抛');

  // Invalid ones
  assert('addChildViewController 给的不是页面',
         // @ts-expect-error requires a UIViewController
         thrown(() => parent.addChildViewController(UIColor.redColor)),
         'TypeError: addChildViewController needs a UIViewController');
  assert('addChildViewController 给 null',
         // @ts-expect-error cannot be null
         thrown(() => parent.addChildViewController(null)),
         'TypeError: addChildViewController needs a UIViewController');
  assert('didMoveToParentViewController 给的不是页面',
         // @ts-expect-error requires a UIViewController or null
         thrown(() => child.didMoveToParentViewController('parent')),
         'TypeError: didMoveToParentViewController needs a UIViewController or null');
  assert('willMoveToParentViewController 可以给 null', thrown(() => child.willMoveToParentViewController(null)), '没抛');
  // Two kinds of cycles. UIKit itself doesn't stop them and adds them anyway; afterwards, walking
  // up the parent chain recurses forever, overflows the stack and crashes (measured). The runtime
  // stops it before adding
  const cycleError = 'TypeError: addChildViewController: a view controller cannot be added ' +
                     'as a child of itself or of one of its own descendants';
  assert('把自己加成自己的子控制器', thrown(() => parent.addChildViewController(parent)), cycleError);
  const grandchild = new UIViewController();
  parent.addChildViewController(child);
  child.addChildViewController(grandchild);
  assert('把祖先加成子控制器', thrown(() => grandchild.addChildViewController(parent)), cycleError);
  assert('被拒之后原来的关系没动', grandchild.parentViewController === child, true);
  grandchild.removeFromParentViewController();
  child.removeFromParentViewController();

  // additionalSafeAreaInsets: read/write round trip
  const insets = child.additionalSafeAreaInsets;
  assert('additionalSafeAreaInsets 默认四边都是 0',
         [insets.top, insets.left, insets.bottom, insets.right].join(','), '0,0,0,0');
  child.additionalSafeAreaInsets = new UIEdgeInsets(1, 2, 44, 4);
  const written = child.additionalSafeAreaInsets;
  assert('additionalSafeAreaInsets 写进去读得回来',
         [written.top, written.left, written.bottom, written.right].join(','), '1,2,44,4');
  assert('additionalSafeAreaInsets 读回来的是 UIEdgeInsets', written instanceof UIEdgeInsets, true);
  assert('additionalSafeAreaInsets 给的不是结构体',
         // @ts-expect-error requires a UIEdgeInsets
         thrown(() => { child.additionalSafeAreaInsets = 44; }).split(':')[0], 'TypeError');

  // ===== A container that draws its own tab bar (switch with the three buttons below) =====
  //
  // This is what UITabBarController does, built by hand from parent/child controllers: a shell page
  // that holds one child page at a time, with a row of buttons underneath to switch.
  const host = ctx.section('父子控制器：自己画的 tab 条（点按钮切换）', 150);
  const shell = new UIViewController();
  ctx.vc.addChildViewController(shell);
  shell.view.translatesAutoresizingMaskIntoConstraints = false;
  shell.view.backgroundColor = UIColor.secondarySystemBackgroundColor;
  shell.view.layer.cornerRadius = 12;
  shell.view.clipsToBounds = true;
  host.addSubview(shell.view);
  NSLayoutConstraint.activateConstraints([
    shell.view.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
    shell.view.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor, { constant: -16 }),
    shell.view.topAnchor.constraintEqualToAnchor(host.topAnchor),
    shell.view.bottomAnchor.constraintEqualToAnchor(host.bottomAnchor),
  ]);
  shell.didMoveToParentViewController(ctx.vc);

  const barHeight = 44;
  const bar = new UIStackView();
  bar.translatesAutoresizingMaskIntoConstraints = false;
  bar.axis = 'horizontal';
  bar.distribution = 'fillEqually';
  bar.backgroundColor = UIColor.systemBackgroundColor;
  shell.view.addSubview(bar);
  NSLayoutConstraint.activateConstraints([
    bar.leadingAnchor.constraintEqualToAnchor(shell.view.leadingAnchor),
    bar.trailingAnchor.constraintEqualToAnchor(shell.view.trailingAnchor),
    bar.bottomAnchor.constraintEqualToAnchor(shell.view.bottomAnchor),
    bar.heightAnchor.constraintEqualToConstant(barHeight),
  ]);

  /** @type {[string, UIColor][]} */
  const specs = [['首页', UIColor.systemIndigoColor], ['行情', UIColor.systemTealColor], ['我的', UIColor.systemOrangeColor]];
  const pages = specs.map(([name, color]) => {
    const page = new UIViewController();
    page.view.backgroundColor = color;
    // The shell's tab bar covers the child page, so the child page's safe-area bottom edge moves up
    // by one bar
    page.additionalSafeAreaInsets = new UIEdgeInsets(0, 0, barHeight, 0);
    const label = new UILabel();
    label.translatesAutoresizingMaskIntoConstraints = false;
    label.text = name + '（这行字贴着安全区的底边）';
    label.textColor = UIColor.whiteColor;
    label.font = UIFont.systemFontOfSize(14, { weight: 'semibold' });
    page.view.addSubview(label);
    const safe = page.view.safeAreaLayoutGuide;
    NSLayoutConstraint.activateConstraints([
      label.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
      label.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor, { constant: -8 }),
    ]);
    return page;
  });

  let current = -1;
  /** @param {number} index */
  const show = (index) => {
    if (index === current) return;
    if (current >= 0) {
      const leaving = pages[current];
      leaving.willMoveToParentViewController(null);
      leaving.view.removeFromSuperview();
      leaving.removeFromParentViewController();
    }
    const entering = pages[index];
    shell.addChildViewController(entering);
    entering.view.translatesAutoresizingMaskIntoConstraints = false;
    shell.view.insertSubview(entering.view, { atIndex: 0 });
    NSLayoutConstraint.activateConstraints([
      entering.view.leadingAnchor.constraintEqualToAnchor(shell.view.leadingAnchor),
      entering.view.trailingAnchor.constraintEqualToAnchor(shell.view.trailingAnchor),
      entering.view.topAnchor.constraintEqualToAnchor(shell.view.topAnchor),
      entering.view.bottomAnchor.constraintEqualToAnchor(shell.view.bottomAnchor),
    ]);
    entering.didMoveToParentViewController(shell);
    current = index;
  };
  specs.forEach(([name], index) => {
    const button = UIButton.buttonWithType('system');
    button.setTitle(name, { forState: ['normal'] });
    button.addEventListener('click', () => {
      show(index);
      console.log('  ✓ 真实触摸：自己画的 tab 条切到「' + name + '」，壳里的子控制器 = ' +
                  shell.childViewControllers.length + ' 个');
    });
    bar.addArrangedSubview(button);
  });
  show(0);
  assert('壳是根页面的子控制器', shell.parentViewController === ctx.vc, true);
  assert('壳里一次只有一个子控制器', shell.childViewControllers.length, 1);
  show(1);
  assert('切换之后还是一个', shell.childViewControllers.length, 1);
  assert('切换之后是第二页', shell.childViewControllers[0] === pages[1], true);
  assert('离开的那一页没有父控制器了', pages[0].parentViewController, null);
  show(0);

  // Did the safe area really make room? The child page doesn't touch the screen edge, so the
  // system's share is 0 and the rest is additionalSafeAreaInsets itself
  // Measured: before the page is in a window, view.safeAreaInsets is 0 and writing
  // additionalSafeAreaInsets doesn't show up in it; it only does once the page is in a window and
  // has been laid out once. So wait until it's there before measuring rather than betting on a
  // fixed duration: when the main thread is busy one second isn't enough (0 has been read,
  // measured).
  // That label's bottom is constrained 8 pt above the safe-area bottom, so its distance from the
  // page's bottom should be 44 + 8
  const insetDeadline = Date.now() + 6000;
  const measureInset = () => {
    const page = pages[0];
    if (page.view.safeAreaInsets.bottom !== barHeight && Date.now() < insetDeadline) {
      setTimeout(measureInset, 100);
      return;
    }
    const label = page.view.subviews[0];
    assert('additionalSafeAreaInsets 生效：子页面的安全区底边 = 44',
           page.view.safeAreaInsets.bottom, barHeight);
    assert('additionalSafeAreaInsets 生效：贴着安全区的那行字离页面底边 52 pt',
           page.view.bounds.height - label.frame.y - label.frame.height, barHeight + 8);
  };
  setTimeout(measureInset, 300);

  // ===== UITabBarController =====
  console.log('--- UITabBarController ---');
  /** @param {string} title */
  const tabPage = (title) => {
    const page = new UIViewController();
    page.title = title;
    return page;
  };
  const tabs = new UITabBarController();
  assert('一开始没有页面', tabs.viewControllers.length, 0);
  assert('没有页面时 selectedIndex', tabs.selectedIndex, -1);
  assert('没有页面时 selectedViewController', tabs.selectedViewController, null);

  const first = tabPage('甲');
  const second = tabPage('乙');
  const third = tabPage('丙');
  tabs.viewControllers = [first, second, third];
  assert('写进三个页面', tabs.viewControllers.length, 3);
  assert('读回来是同一批对象', tabs.viewControllers[1] === second, true);
  assert('默认选中第 0 个', tabs.selectedIndex, 0);
  assert('selectedViewController 跟着', tabs.selectedViewController === first, true);
  assert('页面的 tabBarController 是它', second.tabBarController === tabs, true);
  assert('页面的 parentViewController 也是它', second.parentViewController === tabs, true);
  assert('不在里面的页面 tabBarController 是 null', tabPage('外').tabBarController, null);

  tabs.selectedIndex = 2;
  assert('写 selectedIndex', tabs.selectedViewController === third, true);
  tabs.selectedViewController = second;
  assert('写 selectedViewController', tabs.selectedIndex, 1);
  assert('selectedIndex 越界',
         thrown(() => { tabs.selectedIndex = 3; }),
         'TypeError: selectedIndex 3 is out of range; there are 3 view controllers');
  assert('selectedIndex 给负数', thrown(() => { tabs.selectedIndex = -1; }).split(' is ')[0],
         'TypeError: selectedIndex -1');
  assert('越界之后原来选中的没变', tabs.selectedIndex, 1);
  assert('selectedViewController 给不在里面的页面',
         thrown(() => { tabs.selectedViewController = tabPage('外'); }),
         "TypeError: selectedViewController must be one of this tab bar controller's viewControllers");
  assert('viewControllers 里混了不是页面的',
         // @ts-expect-error requires a UIViewController
         thrown(() => { tabs.viewControllers = [first, UIColor.redColor]; }),
         'TypeError: viewControllers only accepts UIViewController');
  assert('被拒之后页面没变', tabs.viewControllers.length, 3);

  tabs.setViewControllers([first, third], { animated: false });
  assert('setViewControllers 换成两个', tabs.viewControllers.length, 2);
  assert('被换掉的那一页不再属于它', second.tabBarController, null);
  tabs.viewControllers = null;
  assert('写 null 等于清空', tabs.viewControllers.length, 0);
  tabs.viewControllers = [first, second, third];

  // --- What each tab looks like: the page's own tabBarItem ---
  const auto = first.tabBarItem;
  assert('不设也有一个 tabBarItem', auto instanceof UITabBarItem, true);
  assert('系统自动建的 tabBarItem 用的是页面的 title', auto.title, '甲');
  const house = UIImage.systemImageNamed('house');
  const houseFill = UIImage.systemImageNamed('house.fill');
  const item = new UITabBarItem({ title: '首页', image: house, selectedImage: houseFill, tag: 7 });
  first.tabBarItem = item;
  assert('写进去的 tabBarItem 读回来是同一个', first.tabBarItem === item, true);
  assert('构造时给的 title', item.title, '首页');
  assert('构造时给的 image', item.image === house, true);
  // Measured: selectedImage does **not** read back the object that was written. UIKit stores its
  // own copy on write (two reads give the same one, with the same size, it's just not === to the
  // one given). image doesn't do this. Reads always go to native, so this reports it as is
  const readBack = item.selectedImage;
  assert('构造时给的 selectedImage：读得回来', readBack !== null, true);
  assert('selectedImage：尺寸和写进去的一样',
         readBack !== null && houseFill !== null &&
         readBack.size.width === houseFill.size.width, true);
  assert('selectedImage：两次读是同一个对象', item.selectedImage === readBack, true);
  assert('实测：selectedImage 读回来不是写进去的那个对象', readBack === houseFill, false);
  assert('构造时给的 tag', item.tag, 7);
  assert('badgeValue 默认是 null', item.badgeValue, null);
  item.badgeValue = '3';
  assert('badgeValue 写得进去', item.badgeValue, '3');
  item.badgeValue = /** @type {any} */ (12);
  assert('badgeValue 给数：按 String() 转', item.badgeValue, '12');
  item.badgeValue = null;
  assert('badgeValue 写 null 是去掉角标', item.badgeValue, null);
  assert('badgeColor 默认是 null（系统的红色）', item.badgeColor, null);
  item.badgeColor = UIColor.systemIndigoColor;
  assert('badgeColor 写得进去', item.badgeColor === UIColor.systemIndigoColor, true);
  item.isEnabled = false;
  assert('isEnabled 写得进去', item.isEnabled, false);
  item.isEnabled = true;
  first.tabBarItem = null;
  assert('写 null 不是清空：系统又建了一个', first.tabBarItem instanceof UITabBarItem, true);
  assert('重新建的不是原来那个', first.tabBarItem === item, false);
  first.tabBarItem = item;
  assert('tabBarItem 给的不是 UITabBarItem',
         // @ts-expect-error requires a UITabBarItem
         thrown(() => { first.tabBarItem = new UIBarButtonItem({ title: 'x' }); }),
         'TypeError: tabBarItem needs a UITabBarItem or null');
  assert('UITabBarItem 不带参数也能建', new UITabBarItem().title, null);

  // --- Tab bar ---
  const tabBar = tabs.tabBar;
  assert('tabBar 是 UITabBar', tabBar instanceof UITabBar, true);
  assert('tabBar 每次读是同一个', tabs.tabBar === tabBar, true);
  // @ts-expect-error the constructor is private
  assert('UITabBar 不能自己建', thrown(() => new UITabBar()),
         'TypeError: Illegal constructor: UITabBar is created by the runtime, not by new');
  assert('tabBar.tintColor 默认是 systemBlueColor', /** @type {any} */ (tabBar.tintColor) === UIColor.systemBlueColor, true);
  assert('tabBar.unselectedItemTintColor 默认', tabBar.unselectedItemTintColor, null);
  tabBar.tintColor = UIColor.systemPinkColor;
  assert('tabBar.tintColor 写得进去', /** @type {any} */ (tabBar.tintColor) === UIColor.systemPinkColor, true);
  tabBar.unselectedItemTintColor = UIColor.systemGrayColor;
  assert('tabBar.unselectedItemTintColor 写得进去', tabBar.unselectedItemTintColor === UIColor.systemGrayColor, true);

  assert('isTabBarHidden 默认', tabs.isTabBarHidden, false);
  tabs.isTabBarHidden = true;
  assert('isTabBarHidden 写得进去', tabs.isTabBarHidden, true);
  tabs.setTabBarHidden(false, { animated: false });
  assert('setTabBarHidden 改回来', tabs.isTabBarHidden, false);
  if (iosMajor() >= 26) {
    assert('tabBarMinimizeBehavior 默认', tabs.tabBarMinimizeBehavior, 'automatic');
    tabs.tabBarMinimizeBehavior = 'onScrollDown';
    assert('tabBarMinimizeBehavior 写得进去', tabs.tabBarMinimizeBehavior, 'onScrollDown');
    assert('tabBarMinimizeBehavior 写错：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error only those four
      tabs.tabBarMinimizeBehavior = 'always';
    }, () => tabs.tabBarMinimizeBehavior), ENUM_IGNORED);
    tabs.tabBarMinimizeBehavior = 'automatic';
  } else {
    assert('tabBarMinimizeBehavior 在 iOS 26 以下为 undefined', tabs.tabBarMinimizeBehavior, undefined);
  }

  // --- Events ---
  assert('标签栏控制器：不认识的事件名当自定义事件', customEventWorks(tabs, 'not-a-real-event'), '收到一次');
  assert('模态的事件名也能订', thrown(() => tabs.addEventListener('dismiss', () => {})), '没抛');
  let selects = 0;
  tabs.addEventListener('tabselect', () => { selects++; });
  tabs.selectedIndex = 2;
  tabs.selectedIndex = 0;
  // Measured: tabselect is only dispatched when the user taps the tab bar; changing selectedIndex
  // from code doesn't dispatch it
  setTimeout(() => {
    assert('程序改了两次 selectedIndex：tabselect 一次都不派发', selects, 0);
  }, 500);

  // --- Present a real tab UI (tap it, then tap the three tabs at the bottom) ---
  const tabHost = ctx.section('UITabBarController：三个 tab（点它，切换，再点「关闭」）', 44);
  const openTabs = UIButton.buttonWithType('system');
  openTabs.setTitle('弹一个 tab 界面 ↑', { forState: ['normal'] });
  openTabs.backgroundColor = UIColor.systemPinkColor;
  openTabs.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  openTabs.layer.cornerRadius = 10;
  openTabs.frame = new CGRect(16, 0, 180, 44);
  tabHost.addSubview(openTabs);
  openTabs.addEventListener('click', () => {
    const screen = new UITabBarController();
    /** @type {[string, string, UIColor, string | null][]} */
    const cells = [
      ['首页', 'house', UIColor.systemIndigoColor, null],
      ['行情', 'chart.line.uptrend.xyaxis', UIColor.systemTealColor, '3'],
      ['我的', 'person', UIColor.systemOrangeColor, null],
    ];
    screen.viewControllers = cells.map(([title, symbol, color, badge], index) => {
      const page = new UIViewController();
      page.title = title;
      page.view.backgroundColor = color;
      page.tabBarItem = new UITabBarItem({
        title, image: UIImage.systemImageNamed(symbol), badgeValue: badge,
      });
      const close = UIButton.buttonWithType('system');
      close.setTitle('关闭（这是「' + title + '」）', { forState: ['normal'] });
      close.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
      close.frame = new CGRect(40, 140, 260, 44);
      close.addEventListener('click', () => {
        screen.dismissViewController({ animated: true });
      });
      page.view.addSubview(close);
      // The middle page is wrapped in a navigation controller: navigation inside a tab is the most
      // common setup
      if (index !== 1) return page;
      const nav = new UINavigationController(page);
      nav.tabBarItem = page.tabBarItem;
      return nav;
    });
    screen.tabBar.tintColor = UIColor.systemPinkColor;
    screen.modalPresentationStyle = 'fullScreen';
    screen.addEventListener('tabselect', (e) => {
      const picked = /** @type {UITabBarControllerEvent} */ (e).viewController;
      console.log('  ✓ 真实触摸：tabselect，选中的是第 ' + screen.selectedIndex +
                  ' 格，事件带的页面就是 selectedViewController = ' +
                  (picked === screen.selectedViewController));
    });
    ctx.vc.presentViewController(screen, { animated: true });
    console.log('  tab 界面已弹出：点底下的三格切换，再点页面上的「关闭」');
  });

  // ===== Ownership edges (after GC) =====
  // ===== Ownership edges (after GC) =====
  (async () => {
    const keeper = new UIViewController();
    const tabsKeeper = new UITabBarController();
    /** @type {Set<string>} */
    const collected = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });
    (() => {
      const page = new UIViewController();
      /** @type {any} */ (page).probe = '挂在 tab 页面的包装上';
      const cell = new UITabBarItem({ title: '探针' });
      /** @type {any} */ (cell).probe = '挂在 tabBarItem 的包装上';
      page.tabBarItem = cell;
      const replaced = new UIViewController();
      tabsKeeper.viewControllers = [page, replaced];
      tabsKeeper.viewControllers = [page];
      registry.register(replaced, '被换掉的 tab 页面');
    })();
    (() => {
      const kept = new UIViewController();
      /** @type {any} */ (kept).probe = '挂在子控制器的包装上';
      keeper.addChildViewController(kept);
      registry.register(kept, '还在父控制器里的');
      const gone = new UIViewController();
      keeper.addChildViewController(gone);
      gone.removeFromParentViewController();
      registry.register(gone, '移除了的');
    })();
    // Force GC a few seconds later: the first seconds after launch have a few assertions measuring
    // "the main thread isn't blocked" (the file I/O group), and GC pressure colliding with them
    // would turn them red
    await new Promise((resolve) => setTimeout(resolve, 6000));
    const ran = await collectGarbage();
    console.log('--- 容器控制器：持有边 ---');
    if (!ran) {
      console.log('  ! 对照组没被回收，GC 没跑到，这一组未验证');
      return;
    }
    assert('还在父控制器里的子控制器：没被回收', collected.has('还在父控制器里的'), false);
    assert('读回来还是原来那个包装',
           /** @type {any} */ (keeper.childViewControllers[0]).probe, '挂在子控制器的包装上');
    assert('移除了的子控制器：被回收', collected.has('移除了的'), true);

    assert('tab 控制器的页面：没被回收，读回来还是原来那个包装',
           /** @type {any} */ (tabsKeeper.viewControllers[0]).probe, '挂在 tab 页面的包装上');
    assert('页面的 tabBarItem：读回来还是原来那个包装',
           /** @type {any} */ (tabsKeeper.viewControllers[0].tabBarItem).probe, '挂在 tabBarItem 的包装上');
    assert('被换掉的 tab 页面：被回收', collected.has('被换掉的 tab 页面'), true);
    console.log('--- 容器控制器：以上断言跑完 ---');
  })();
}
