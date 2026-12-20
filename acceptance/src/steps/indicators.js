// Two views that show "in progress": UIActivityIndicatorView (spinner) and UIProgressView (progress
// bar). They're UIView subclasses, not controls, and have no events.
//
// The expected values here were all measured with native probes on the iPhone Air simulator (iOS
// 27.2) before writing any code, not taken from the header comments. The measurements that defy
// intuition:
//   - A new spinner is **hidden** (hidesWhenStopped defaults to true, and it hasn't started
//     spinning)
//   - Both new views have a frame width of 0; the spinner's height is 0 too
//   - The progress bar's height is fixed by its style: writing frame can't change it, only a height
//     constraint can
//   - The progress bar's tint and image are either/or: write one, and the system clears the other

import { enumIgnored, ENUM_IGNORED } from '../support.js';

/**
 * @param {string} label
 * @param {() => void} fn
 * @param {string} needle a substring the error message should contain
 */
function throws(label, fn, needle) {
  try {
    fn();
    console.log('  ✗ ' + label + ' = 没抛（期望抛 ' + needle + '）');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const passed = err instanceof TypeError && message.includes(needle);
    console.log((passed ? '  ✓ ' : '  ✗ ') + label + ' = ' + message +
                (passed ? '' : '（期望 TypeError，信息里有 ' + needle + '）'));
  }
}

// If a group of assertions throws midway (say, the class isn't bound yet), only that group is lost,
// not the steps after it
/**
 * @param {string} name
 * @param {() => void} fn
 */
function group(name, fn) {
  try {
    fn();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log('  ✗ ' + name + ' 这一组中断了 = ' + message + '（期望跑完）');
  }
}

/** @param {import("../main.js").StepContext} ctx */
export function stepIndicators(ctx) {
  const { assert } = ctx;
  const host = ctx.section('转圈和进度条：UIActivityIndicatorView / UIProgressView', 150);

  // =====================================================================
  console.log('--- UIActivityIndicatorView ---');

  group('转圈：默认值', () => {
    const spinner = new UIActivityIndicatorView();
    assert('是 UIView 的子类', spinner instanceof UIView, true);
    assert('不是控件', spinner instanceof UIControl, false);
    assert('默认样式 medium', spinner.activityIndicatorViewStyle, 'medium');
    assert('默认停下就隐藏', spinner.hidesWhenStopped, true);
    assert('默认没在转', spinner.isAnimating, false);
    // Not spinning yet + hidden when stopped = hidden from the moment it's created
    assert('所以新建的转圈是隐藏的', spinner.isHidden, true);
    assert('默认颜色是 secondaryLabelColor', spinner.color === UIColor.secondaryLabelColor, true);
    assert('默认 frame 宽 0', spinner.frame.width, 0);
    assert('默认 frame 高 0', spinner.frame.height, 0);
    assert('medium 自己想要的大小是 20×20',
           spinner.intrinsicContentSize.width + '×' + spinner.intrinsicContentSize.height,
           '20×20');
  });

  group('转圈：样式', () => {
    const spinner = new UIActivityIndicatorView();
    spinner.activityIndicatorViewStyle = 'large';
    assert('样式写得进去', spinner.activityIndicatorViewStyle, 'large');
    assert('large 自己想要的大小是 37×37',
           spinner.intrinsicContentSize.width + '×' + spinner.intrinsicContentSize.height,
           '37×37');
    // Changing the style only changes the "desired size"; frame doesn't follow
    assert('换样式不改 frame', spinner.frame.width, 0);
    spinner.sizeToFit();
    assert('sizeToFit 之后 frame 是 37×37',
           spinner.frame.width + '×' + spinner.frame.height, '37×37');
    spinner.activityIndicatorViewStyle = 'medium';
    assert('换回 medium', spinner.activityIndicatorViewStyle, 'medium');
    assert('想要的大小回到 20', spinner.intrinsicContentSize.width, 20);

    assert('不认识的样式：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      spinner.activityIndicatorViewStyle = 'small';
    }, () => spinner.activityIndicatorViewStyle), ENUM_IGNORED);
    // The three values the header deprecates (since iOS 13) are not bound
    for (const old of ['gray', 'white', 'whiteLarge']) {
      assert('废弃的样式 ' + old + '：不抛、值不变', enumIgnored(() => {
        // @ts-expect-error deprecated styles are not bound
        spinner.activityIndicatorViewStyle = old;
      }, () => spinner.activityIndicatorViewStyle), ENUM_IGNORED);
    }
    assert('样式给数字：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error the style is a string
      spinner.activityIndicatorViewStyle = 101;
    }, () => spinner.activityIndicatorViewStyle), ENUM_IGNORED);
    assert('被拒之后原值没动', spinner.activityIndicatorViewStyle, 'medium');
  });

  group('转圈：开始和停下', () => {
    const spinner = new UIActivityIndicatorView();
    assert('startAnimating 没有返回值', spinner.startAnimating(), undefined);
    assert('开始之后在转', spinner.isAnimating, true);
    assert('开始之后自己显示出来', spinner.isHidden, false);
    spinner.startAnimating();
    assert('再调一次还是在转', spinner.isAnimating, true);
    assert('stopAnimating 没有返回值', spinner.stopAnimating(), undefined);
    assert('停下之后不转了', spinner.isAnimating, false);
    assert('停下之后自己隐藏', spinner.isHidden, true);
    spinner.stopAnimating();
    assert('没在转时再停一次不出错', spinner.isAnimating, false);

    try {
      // @ts-expect-error isAnimating is read-only
      spinner.isAnimating = true;
      console.log('  ✗ isAnimating 只读 = 居然能写（期望抛 TypeError）');
    } catch (err) {
      assert('isAnimating 只读', err instanceof TypeError, true);
    }
    assert('写不进去，还是没在转', spinner.isAnimating, false);
  });

  group('转圈：hidesWhenStopped', () => {
    const spinner = new UIActivityIndicatorView();
    spinner.hidesWhenStopped = false;
    assert('hidesWhenStopped 写得进去', spinner.hidesWhenStopped, false);
    // Measured: changing this property takes effect immediately, without waiting for the next start
    // or stop
    assert('改成 false 当场显示出来', spinner.isHidden, false);
    spinner.startAnimating();
    spinner.stopAnimating();
    assert('停下之后仍然显示', spinner.isHidden, false);
    spinner.hidesWhenStopped = true;
    assert('改回 true 当场隐藏', spinner.isHidden, true);
    // Converted to boolean per Web IDL: 0 is false, a non-empty string is true
    // @ts-expect-error the type requires a boolean; at runtime it's converted per Web IDL
    spinner.hidesWhenStopped = 0;
    assert('0 转成 false', spinner.hidesWhenStopped, false);
    // @ts-expect-error same as above
    spinner.hidesWhenStopped = 'false';
    assert("'false' 是非空字符串，转成 true", spinner.hidesWhenStopped, true);
  });

  group('转圈：颜色', () => {
    const spinner = new UIActivityIndicatorView();
    spinner.color = UIColor.systemBlueColor;
    assert('收 UIColor 对象，读回来还是同一个', spinner.color === UIColor.systemBlueColor, true);
    spinner.color = UIColor.systemOrangeColor;
    spinner.activityIndicatorViewStyle = 'large';
    assert('换样式不会把颜色改回去', spinner.color === UIColor.systemOrangeColor, true);

    let threw = false;
    try {
      // @ts-expect-error color string is rejected in 0.1.0
      spinner.color = 'not-a-color';
    } catch (err) {
      threw = err instanceof TypeError;
    }
    assert('传字符串颜色抛 TypeError', threw, true);
    assert('抛错后保留旧值', spinner.color === UIColor.systemOrangeColor, true);

    // The header marks it null_resettable: writing null isn't "no color", it resets to the default
    spinner.color = null;
    assert('写 null 退回默认颜色', spinner.color === UIColor.secondaryLabelColor, true);
  });

  group('转圈：能继承', () => {
    const mine = new (class Mine extends UIActivityIndicatorView {})();
    assert('子类 new 出来是转圈', mine instanceof UIActivityIndicatorView, true);
    assert('子类读得到原生属性', mine.isAnimating, false);
  });

  // =====================================================================
  console.log('--- UIProgressView ---');

  group('进度条：默认值', () => {
    const bar = new UIProgressView();
    assert('是 UIView 的子类', bar instanceof UIView, true);
    assert('不是控件', bar instanceof UIControl, false);
    assert('默认样式 default', bar.progressViewStyle, 'default');
    assert('默认进度 0', bar.progress, 0);
    assert('默认没有已完成部分的着色', bar.progressTintColor, null);
    assert('默认没有未完成部分的着色', bar.trackTintColor, null);
    assert('默认没有已完成部分的图片', bar.progressImage, null);
    assert('默认没有未完成部分的图片', bar.trackImage, null);
    assert('默认不隐藏', bar.isHidden, false);
    assert('默认 frame 宽 0', bar.frame.width, 0);
    assert('默认 frame 高 4', bar.frame.height, 4);
    // It has no opinion on width (-1 is the system's "no desired value"); the height is 4
    assert('自己想要的大小：宽没有意见，高 4',
           bar.intrinsicContentSize.width + '×' + bar.intrinsicContentSize.height, '-1×4');
    // NSProgress isn't bound, so this property doesn't exist, rather than being a placeholder that
    // throws when read
    assert('observedProgress 没接：属性不存在', 'observedProgress' in bar, false);
  });

  group('进度条：进度', () => {
    const bar = new UIProgressView();
    bar.progress = 0.5;
    assert('进度写得进去', bar.progress, 0.5);
    // Native stores a 32-bit float; it reads back as the nearest 32-bit number
    bar.progress = 0.3;
    assert('读回来是 32 位浮点能表示的值', bar.progress, Math.fround(0.3));
    bar.progress = 1.5;
    assert('大于 1 被收到 1', bar.progress, 1);
    bar.progress = -0.5;
    assert('小于 0 被收到 0', bar.progress, 0);

    // Converted to number per Web IDL
    // @ts-expect-error the type requires a number; at runtime it's converted per Web IDL
    bar.progress = '0.25';
    assert("'0.25' 转成 0.25", bar.progress, 0.25);
    // @ts-expect-error same as above
    bar.progress = null;
    assert('null 转成 0', bar.progress, 0);

    bar.progress = 0.75;
    throws('进度给 undefined 被拒', () => {
      // @ts-expect-error doesn't convert to a number
      bar.progress = undefined;
    }, 'progress must be a finite number');
    throws('进度给 NaN 被拒', () => { bar.progress = NaN; },
           'progress must be a finite number');
    throws('进度给 Infinity 被拒', () => { bar.progress = Infinity; },
           'progress must be a finite number');
    throws('进度给转不出数的字符串被拒', () => {
      // @ts-expect-error doesn't convert to a number
      bar.progress = 'half';
    }, 'progress must be a finite number');
    assert('被拒之后原值没动', bar.progress, 0.75);
  });

  group('进度条：setProgress', () => {
    const bar = new UIProgressView();
    assert('setProgress 没有返回值', bar.setProgress(0.8, { animated: true }), undefined);
    // With animation, the property is the target value immediately, not the value halfway through
    // the animation
    assert('带动画：读回来当场是目标值', bar.progress, Math.fround(0.8));
    bar.setProgress(0.2, { animated: false });
    assert('不带动画', bar.progress, Math.fround(0.2));
    bar.setProgress(0.6);
    assert('不传 options 就是不带动画', bar.progress, Math.fround(0.6));
    // @ts-expect-error options passed as null counts as an empty object
    bar.setProgress(0.4, null);
    assert('options 传 null 视为没带', bar.progress, Math.fround(0.4));
    bar.setProgress(0.1, { animated: undefined });
    assert('animated 是 undefined 视为没带', bar.progress, Math.fround(0.1));
    bar.setProgress(2, { animated: true });
    assert('大于 1 被收到 1', bar.progress, 1);
    bar.setProgress(-1);
    assert('小于 0 被收到 0', bar.progress, 0);

    bar.setProgress(0.5);
    throws('setProgress 不给进度被拒', () => {
      // @ts-expect-error missing progress
      bar.setProgress();
    }, 'progress must be a finite number');
    throws('setProgress 给转不出数的值被拒', () => {
      // @ts-expect-error doesn't convert to a number
      bar.setProgress('full', { animated: true });
    }, 'progress must be a finite number');
    assert('被拒之后原值没动', bar.progress, 0.5);
  });

  group('进度条：样式和高度', () => {
    const bar = new UIProgressView();
    bar.progressViewStyle = 'bar';
    assert('样式写得进去', bar.progressViewStyle, 'bar');
    // bar is thinner than default. The exact height depends on the screen scale (2.67 measured on a
    // 3x screen)
    assert('bar 样式比 4 细', bar.frame.height < 4, true);
    bar.progressViewStyle = 'default';
    assert('换回 default 高度回到 4', bar.frame.height, 4);

    assert('不认识的样式：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      bar.progressViewStyle = 'thick';
    }, () => bar.progressViewStyle), ENUM_IGNORED);
    assert('被拒之后原值没动', bar.progressViewStyle, 'default');

    // The height is fixed by the style: writing frame only gets the width through
    bar.frame = new CGRect(0, 0, 200, 30);
    assert('写 frame：宽度进去了', bar.frame.width, 200);
    assert('写 frame：高度没进去，还是 4', bar.frame.height, 4);

    // To change the height, use a constraint
    const thick = new UIProgressView();
    thick.translatesAutoresizingMaskIntoConstraints = false;
    host.addSubview(thick);
    NSLayoutConstraint.activateConstraints([
      thick.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
      thick.widthAnchor.constraintEqualToConstant(120),
      thick.topAnchor.constraintEqualToAnchor(host.topAnchor, { constant: 8 }),
      thick.heightAnchor.constraintEqualToConstant(12),
    ]);
    // Lay out against the section itself, not ctx.vc.view: by the time this step runs, the
    // navigation step has replaced the window's root page, ctx.vc.view isn't in the window, and
    // laying out against it can't reach this section
    host.layoutIfNeeded();
    assert('高度约束改得动高度', thick.frame.height, 12);
    thick.removeFromSuperview();
  });

  group('进度条：着色', () => {
    const bar = new UIProgressView();
    bar.progressTintColor = UIColor.systemGreenColor;
    assert('已完成部分的着色读回 UIColor', bar.progressTintColor === UIColor.systemGreenColor, true);
    bar.trackTintColor = UIColor.systemGrayColor;
    assert('未完成部分的着色读回 UIColor', bar.trackTintColor === UIColor.systemGrayColor, true);
    bar.progressTintColor = UIColor.systemRedColor;
    assert('可重新赋值 UIColor 对象', bar.progressTintColor === UIColor.systemRedColor, true);

    let threw = false;
    try {
      // @ts-expect-error color string is rejected in 0.1.0
      bar.progressTintColor = 'not-a-color';
    } catch (err) {
      threw = err instanceof TypeError;
    }
    assert('传字符串颜色抛 TypeError（已完成部分）', threw, true);
    assert('抛错后保留旧值（已完成部分）', bar.progressTintColor === UIColor.systemRedColor, true);
    assert('保留旧值（未完成部分）', bar.trackTintColor === UIColor.systemGrayColor, true);

    bar.progressTintColor = null;
    bar.trackTintColor = null;
    assert('已完成部分的着色可以清掉', bar.progressTintColor, null);
    assert('未完成部分的着色可以清掉', bar.trackTintColor, null);
  });

  group('进度条：图片', () => {
    const bar = new UIProgressView();
    const star = UIImage.systemImageNamed('star.fill');
    const circle = UIImage.systemImageNamed('circle.fill');
    bar.progressImage = star;
    bar.trackImage = circle;
    assert('已完成部分的图片读回来是同一个对象', bar.progressImage === star, true);
    assert('未完成部分的图片读回来是同一个对象', bar.trackImage === circle, true);

    throws('图片给颜色对象被拒', () => {
      // @ts-expect-error requires a UIImage
      bar.progressImage = UIColor.redColor;
    }, 'UIProgressView.progressImage needs a UIImage or null, got UIColor');
    throws('图片给字符串被拒', () => {
      // @ts-expect-error requires a UIImage
      bar.trackImage = 'star.fill';
    }, 'UIProgressView.trackImage needs a UIImage or null, got "star.fill"');
    assert('被拒之后原值没动（已完成部分）', bar.progressImage === star, true);
    assert('被拒之后原值没动（未完成部分）', bar.trackImage === circle, true);

    bar.progressImage = null;
    bar.trackImage = null;
    assert('已完成部分的图片可以清掉', bar.progressImage, null);
    assert('未完成部分的图片可以清掉', bar.trackImage, null);

    // Tint and image are either/or (measured): writing an image clears the tint on the same side;
    // writing a tint clears the image on the same side; writing the tint as null doesn't affect the
    // image
    bar.progressTintColor = UIColor.systemRedColor;
    bar.progressImage = star;
    assert('写图片之后，同一侧的着色没了', bar.progressTintColor, null);
    bar.progressTintColor = UIColor.systemGreenColor;
    assert('再写着色，同一侧的图片没了', bar.progressImage, null);
    bar.progressImage = star;
    bar.progressTintColor = null;
    assert('着色写成 null 不影响图片', bar.progressImage === star, true);

    bar.trackTintColor = UIColor.systemRedColor;
    bar.trackImage = circle;
    assert('另一侧也一样：写图片，着色没了', bar.trackTintColor, null);
    bar.trackTintColor = UIColor.systemGreenColor;
    assert('另一侧也一样：写着色，图片没了', bar.trackImage, null);
    // The two sides are independent
    assert('两侧互不影响：已完成部分的图片还在', bar.progressImage === star, true);
  });

  group('进度条：能继承', () => {
    const mine = new (class Mine extends UIProgressView {})();
    assert('子类 new 出来是进度条', mine instanceof UIProgressView, true);
    assert('子类读得到原生属性', mine.progress, 0);
  });

  // =====================================================================
  // What's on screen. Whether things are visible, spinning, and whether the bars move needs a
  // person to look
  group('屏幕上', () => {
    const guide = host.safeAreaLayoutGuide;

    // First row: three spinners
    const row = new UIStackView();
    row.translatesAutoresizingMaskIntoConstraints = false;
    row.spacing = 24;
    row.alignment = 'center';
    host.addSubview(row);

    const small = new UIActivityIndicatorView();
    small.startAnimating();
    const large = new UIActivityIndicatorView();
    large.activityIndicatorViewStyle = 'large';
    large.color = UIColor.systemOrangeColor;
    large.startAnimating();
    // Stopped but not hidden: a still spinner is visible
    const still = new UIActivityIndicatorView();
    still.hidesWhenStopped = false;
    for (const s of [small, large, still]) row.addArrangedSubview(s);

    // The three progress bars below: default, retinted and taller, bar style
    const plain = new UIProgressView();
    const tinted = new UIProgressView();
    tinted.progressTintColor = UIColor.systemGreenColor;
    tinted.trackTintColor = UIColor.systemGray4Color;
    const thin = new UIProgressView();
    thin.progressViewStyle = 'bar';
    thin.progress = 0.5;

    const bars = [plain, tinted, thin];
    /** @type {NSLayoutConstraint[]} */
    const constraints = [
      row.leadingAnchor.constraintEqualToAnchor(guide.leadingAnchor, { constant: 16 }),
      row.topAnchor.constraintEqualToAnchor(guide.topAnchor, { constant: 8 }),
      row.heightAnchor.constraintEqualToConstant(44),
      tinted.heightAnchor.constraintEqualToConstant(10),
    ];
    bars.forEach((bar, i) => {
      bar.translatesAutoresizingMaskIntoConstraints = false;
      host.addSubview(bar);
      constraints.push(
        bar.leadingAnchor.constraintEqualToAnchor(guide.leadingAnchor, { constant: 16 }),
        bar.trailingAnchor.constraintEqualToAnchor(guide.trailingAnchor, { constant: -16 }),
        bar.topAnchor.constraintEqualToAnchor(guide.topAnchor, { constant: 68 + i * 26 }),
      );
    });
    NSLayoutConstraint.activateConstraints(constraints);
    host.layoutIfNeeded();

    // Once in a stack view, the size comes from its own desired size
    assert('排进栈视图：medium 是 20×20',
           small.frame.width + '×' + small.frame.height, '20×20');
    assert('排进栈视图：large 是 37×37',
           large.frame.width + '×' + large.frame.height, '37×37');
    assert('进度条被约束拉开：宽 = 安全区宽 - 32',
           plain.frame.width, guide.layoutFrame.width - 32);
    assert('没给高度约束的那条高 4', plain.frame.height, 4);
    assert('给了高度约束的那条高 10', tinted.frame.height, 10);

    // One notch every 0.6 seconds; start over when full
    let step = 0;
    setInterval(() => {
      step = (step + 1) % 11;
      const value = step / 10;
      // The jump back to 0 isn't animated, otherwise the bar would be seen going backwards
      plain.setProgress(value, { animated: step !== 0 });
      tinted.setProgress(value, { animated: step !== 0 });
    }, 600);

    console.log('  · 屏幕上应该看到（要人看）：一排三个转圈——小的在转、大的橙色在转、' +
                '第三个不动；下面三条进度条——前两条每 0.6 秒走一格（第二条绿色、更粗），' +
                '第三条细的停在一半');
  });
}
