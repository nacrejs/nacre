import { customEventWorks, enumIgnored, ENUM_IGNORED, iosMajor } from '../support.js';
// Value controls: UISwitch, UISlider, UIStepper, UISegmentedControl, UIPageControl, UIDatePicker.
// All six are subclasses of UIControl; listen to change for "the value changed".
//
// Where the expected values come from: defaults and edge-case behavior were measured with a small
// native program without UI on an iPhone Air simulator (iOS 27.2). The few marked "expectation not
// measured" could not be measured (that small program has no UIApplication, so control events
// cannot be dispatched) and were written following UIKit conventions.

/** @param {import("../main.js").StepContext} ctx */
export function stepValueControls(ctx) {
  const { assert } = ctx;
  console.log('--- 数值控件 ---');

  // When the tests are merged before the implementation exists: name the missing classes and stop,
  // so a ReferenceError does not take the later steps down with it
  const missing = ['UISwitch', 'UISlider', 'UIStepper', 'UISegmentedControl',
                   'UIPageControl', 'UIDatePicker']
    .filter((name) => typeof (/** @type {any} */ (globalThis))[name] !== 'function');
  if (missing.length > 0) {
    for (const name of missing) console.log('  ✗ 运行时里还没有 ' + name);
    return;
  }

  /**
   * This part should throw TypeError. Throwing something else, or not throwing, counts as a failure
   * @param {string} label
   * @param {() => void} fn
   */
  const rejects = (label, fn) => {
    try {
      fn();
      console.log('  ✗ ' + label + '：居然通过了');
    } catch (err) {
      const e = /** @type {Error} */ (err);
      console.log((e instanceof TypeError ? '  ✓ ' : '  ✗ ') + label + '：' +
                  (e instanceof TypeError ? '' : '抛的不是 TypeError，') + e.message);
    }
  };
  /** Members not bound yet: the class has no such name at all, not "exists but throws when read"
   * @param {object} target @param {string[]} names */
  const absent = (target, names) => {
    for (const name of names) {
      assert('还没接：' + target.constructor.name + '.' + name + ' 不存在', name in target, false);
    }
  };

  const star = UIImage.systemImageNamed('star.fill');
  const circle = UIImage.systemImageNamed('circle.fill');
  if (star === null || circle === null) {
    console.log('  ✗ 取不到 SF Symbol，这一步跑不了');
    return;
  }

  // =====================================================================
  // UISwitch
  // =====================================================================
  console.log('  --- UISwitch ---');
  {
    const sw = new UISwitch();
    assert('UISwitch 是 UIControl', sw instanceof UIControl, true);
    assert('也是 UIView', sw instanceof UIView, true);
    assert('默认是关的', sw.isOn, false);
    assert('默认 onTintColor 是 null（用系统的绿色）', sw.onTintColor, null);
    assert('默认 thumbTintColor 是 null', sw.thumbTintColor, null);
    assert('默认 isEnabled（继承自 UIControl）', sw.isEnabled, true);
    assert('默认 state', sw.state.join(','), 'normal');

    sw.isOn = true;
    assert('isOn 可写', sw.isOn, true);
    sw.isOn = false;
    // @ts-expect-error the type wants a boolean; at runtime it is converted by truthiness
    sw.isOn = 'false';
    assert("isOn = 'false'：非空字符串是真", sw.isOn, true);
    // @ts-expect-error same as above
    sw.isOn = 0;
    assert('isOn = 0：假', sw.isOn, false);

    sw.setOn(true);
    assert('setOn(true)', sw.isOn, true);
    sw.setOn(false, { animated: true });
    assert('setOn(false, { animated: true })：值当场就变', sw.isOn, false);
    sw.setOn(true, { animated: undefined });
    assert('animated 是 undefined 视为没带', sw.isOn, true);
    sw.setOn(false, {});

    sw.onTintColor = UIColor.systemGreenColor;
    assert('onTintColor 读回 UIColor', sw.onTintColor === UIColor.systemGreenColor, true);
    sw.onTintColor = UIColor.systemRedColor;
    assert('onTintColor 可改 UIColor', sw.onTintColor === UIColor.systemRedColor, true);
    let swBadColor = false;
    try {
      // @ts-expect-error color string is rejected in 0.1.0
      sw.onTintColor = 'not-a-color';
    } catch (e) {
      swBadColor = e instanceof TypeError;
    }
    assert('onTintColor 写字符串抛 TypeError，保留旧值',
           swBadColor && sw.onTintColor === UIColor.systemRedColor, true);
    sw.onTintColor = null;
    assert('onTintColor 写 null：回到系统默认', sw.onTintColor, null);
    sw.thumbTintColor = UIColor.colorWithRed(1, { green: 1, blue: 1, alpha: 0.5 });
    assert('thumbTintColor 可写', sw.thumbTintColor instanceof UIColor, true);
    sw.thumbTintColor = null;
    assert('thumbTintColor 写 null', sw.thumbTintColor, null);

    // The size is set by the system; writing frame cannot change it (header: the frame size
    // is ignored)
    const before = sw.frame.width;
    sw.frame = new CGRect(0, 0, 200, 100);
    assert('写 frame 改不了开关的宽', sw.frame.width, before);
    assert('也改不了高', sw.frame.height < 100, true);

    // The three members that only work on Mac and the two images that stopped working in iOS 7 are
    // not bound
    absent(sw, ['title', 'style', 'preferredStyle', 'onImage', 'offImage']);
  }

  // =====================================================================
  // UISlider
  // =====================================================================
  console.log('  --- UISlider ---');
  {
    const slider = new UISlider();
    assert('UISlider 是 UIControl', slider instanceof UIControl, true);
    assert('默认 value', slider.value, 0);
    assert('默认 minimumValue', slider.minimumValue, 0);
    assert('默认 maximumValue', slider.maximumValue, 1);
    assert('默认 isContinuous', slider.isContinuous, true);
    assert('默认 minimumValueImage', slider.minimumValueImage, null);
    assert('默认 maximumValueImage', slider.maximumValueImage, null);
    assert('默认 minimumTrackTintColor', slider.minimumTrackTintColor, null);
    assert('默认 maximumTrackTintColor', slider.maximumTrackTintColor, null);
    assert('默认 thumbTintColor', slider.thumbTintColor, null);
    if (iosMajor() >= 26) {
      assert('默认 sliderStyle', slider.sliderStyle, 'default');
    } else {
      assert('sliderStyle 在 iOS 26 以下为 undefined', slider.sliderStyle, undefined);
    }
    assert('默认没有自定义的滑块图', slider.thumbImageForState('normal'), null);
    assert('默认 currentThumbImage', slider.currentThumbImage, null);
    assert('默认 currentMinimumTrackImage', slider.currentMinimumTrackImage, null);
    assert('默认 currentMaximumTrackImage', slider.currentMaximumTrackImage, null);

    slider.value = 0.5;
    assert('value 可写', slider.value, 0.5);
    slider.value = 0.3;
    // Native is a 32-bit float
    assert('value = 0.3 读回来是单精度的 0.3', slider.value, Math.fround(0.3));
    slider.value = 5;
    assert('超过上限：钉在 maximumValue', slider.value, 1);
    slider.value = -5;
    assert('低于下限：钉在 minimumValue', slider.value, 0);
    // @ts-expect-error the type wants a number; the runtime converts it
    slider.value = '0.25';
    assert('value 给数字字符串：按数用', slider.value, 0.25);
    rejects('value 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      slider.value = 'half';
    });
    rejects('value = undefined', () => {
      // @ts-expect-error cannot be undefined
      slider.value = undefined;
    });
    assert('被拒之后原值没动', slider.value, 0.25);

    slider.maximumValue = 100;
    assert('maximumValue 可写', slider.maximumValue, 100);
    slider.minimumValue = 10;
    assert('minimumValue 可写', slider.minimumValue, 10);
    assert('抬高下限，value 跟着被钉上来', slider.value, 10);
    slider.value = 40;
    slider.setValue(70);
    assert('setValue(70)', slider.value, 70);
    slider.setValue(30, { animated: true });
    assert('setValue(30, { animated: true })：值当场就变', slider.value, 30);
    slider.setValue(999, { animated: false });
    assert('setValue 也会被钉住', slider.value, 100);
    rejects('setValue 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      slider.setValue('max');
    });
    // Measured: writing a minimum larger than the maximum does not raise an error; the maximum is
    // raised to equal the minimum
    slider.minimumValue = 200;
    assert('下限写得比上限大：上限被抬上来', slider.maximumValue, 200);
    assert('value 也跟着', slider.value, 200);
    slider.minimumValue = 0;
    slider.maximumValue = 1;

    slider.isContinuous = false;
    assert('isContinuous 可写', slider.isContinuous, false);
    slider.isContinuous = true;

    slider.minimumTrackTintColor = UIColor.systemOrangeColor;
    assert('minimumTrackTintColor 可写', slider.minimumTrackTintColor === UIColor.systemOrangeColor, true);
    slider.maximumTrackTintColor = UIColor.systemGrayColor;
    assert('maximumTrackTintColor 可写', slider.maximumTrackTintColor === UIColor.systemGrayColor, true);
    slider.thumbTintColor = UIColor.whiteColor;
    assert('thumbTintColor 可写', slider.thumbTintColor === UIColor.whiteColor, true);
    slider.minimumTrackTintColor = null;
    slider.maximumTrackTintColor = null;
    slider.thumbTintColor = null;
    assert('三个颜色都能写回 null',
           [slider.minimumTrackTintColor, slider.maximumTrackTintColor,
            slider.thumbTintColor].join(','), ',,');

    if (iosMajor() >= 26) {
      slider.sliderStyle = 'thumbless';
      assert('sliderStyle 可写', slider.sliderStyle, 'thumbless');
      assert('不认识的 sliderStyle：不抛、值不变', enumIgnored(() => {
        // @ts-expect-error no such style
        slider.sliderStyle = 'round';
      }, () => slider.sliderStyle), ENUM_IGNORED);
      assert('被拒之后 sliderStyle 没动', slider.sliderStyle, 'thumbless');
      slider.sliderStyle = 'default';
    }

    // ---- Images at both ends ----
    slider.minimumValueImage = star;
    assert('minimumValueImage 写进去的对象原样读回来', slider.minimumValueImage === star, true);
    slider.maximumValueImage = circle;
    assert('maximumValueImage 同上', slider.maximumValueImage === circle, true);
    rejects('minimumValueImage 给字符串', () => {
      // @ts-expect-error expects a UIImage
      slider.minimumValueImage = 'star.fill';
    });
    rejects('minimumValueImage 给别的原生对象', () => {
      // @ts-expect-error expects a UIImage
      slider.minimumValueImage = UIColor.redColor;
    });
    assert('被拒之后原来的图还在', slider.minimumValueImage === star, true);
    slider.minimumValueImage = null;
    slider.maximumValueImage = null;
    assert('写 null 清掉', slider.minimumValueImage, null);

    // ---- The three per-state images ----
    slider.setThumbImage(star, { forState: ['normal'] });
    assert('setThumbImage 之后按状态取回来是同一个对象',
           slider.thumbImageForState('normal') === star, true);
    // Measured: a state that was never set falls back to the normal image, not null
    assert('没设过的状态回退到 normal', slider.thumbImageForState('highlighted') === star, true);
    slider.setThumbImage(circle, { forState: ['highlighted'] });
    assert('highlighted 单独设了就用它自己的',
           slider.thumbImageForState('highlighted') === circle, true);
    slider.setMinimumTrackImage(star, { forState: ['normal'] });
    assert('setMinimumTrackImage', slider.minimumTrackImageForState('normal') === star, true);
    slider.setMaximumTrackImage(circle, { forState: ['normal'] });
    assert('setMaximumTrackImage', slider.maximumTrackImageForState('normal') === circle, true);
    assert('currentMinimumTrackImage 是当前状态那张', slider.currentMinimumTrackImage === star, true);
    assert('currentMaximumTrackImage 同上', slider.currentMaximumTrackImage === circle, true);
    // Measured (slider not in a window): after setting a thumb image, currentThumbImage is
    // still null. Whether the same holds in a window was not measured, so this is only printed,
    // not asserted
    console.log('  · 设了滑块图之后 currentThumbImage =', String(slider.currentThumbImage));
    rejects('setThumbImage 缺 forState', () => {
      // @ts-expect-error forState is required
      slider.setThumbImage(star, {});
    });
    rejects('setThumbImage 状态名写错', () => {
      // @ts-expect-error no such state
      slider.setThumbImage(star, { forState: ['pressed'] });
    });
    rejects('setThumbImage 给的不是图', () => {
      // @ts-expect-error expects a UIImage
      slider.setThumbImage(UIColor.redColor, { forState: ['normal'] });
    });
    rejects('thumbImageForState 状态名写错', () => {
      // @ts-expect-error no such state
      slider.thumbImageForState('pressed');
    });
    slider.setThumbImage(null, { forState: ['highlighted'] });
    slider.setThumbImage(null, { forState: ['normal'] });
    slider.setMinimumTrackImage(null, { forState: ['normal'] });
    slider.setMaximumTrackImage(null, { forState: ['normal'] });
    assert('三张图都能用 null 清掉',
           [slider.thumbImageForState('normal'), slider.minimumTrackImageForState('normal'),
            slider.maximumTrackImageForState('normal')].join(','), ',,');

    // ---- Where the track and thumb are ----
    const bounds = { x: 0, y: 0, width: 300, height: 34 };
    const track = slider.trackRectForBounds(bounds);
    assert('trackRectForBounds 给的是 CGRect', track instanceof CGRect, true);
    assert('轨道在给的范围里面', track.width > 0 && track.width <= 300 && track.x >= 0, true);
    const atMin = slider.thumbRectForBounds(bounds, { trackRect: track, value: 0 });
    const atMax = slider.thumbRectForBounds(bounds, { trackRect: track, value: 1 });
    assert('thumbRectForBounds 给的是 CGRect', atMin instanceof CGRect, true);
    assert('值越大滑块越靠右', atMax.x > atMin.x, true);
    assert('两头的图没设时，minimumValueImageRectForBounds 是空的',
           slider.minimumValueImageRectForBounds(bounds).width, 0);
    assert('maximumValueImageRectForBounds 同上',
           slider.maximumValueImageRectForBounds(bounds).width, 0);
    rejects('thumbRectForBounds 缺 trackRect', () => {
      // @ts-expect-error trackRect and value are both required
      slider.thumbRectForBounds(bounds, { value: 0 });
    });
    rejects('thumbRectForBounds 缺 value', () => {
      // @ts-expect-error same as above
      slider.thumbRectForBounds(bounds, { trackRect: track });
    });
    rejects('trackRectForBounds 给的不是矩形', () => {
      // @ts-expect-error expects a rect
      slider.trackRectForBounds(300);
    });

    // The tick marks group needs two more classes bound; not done yet
    absent(slider, ['trackConfiguration']);
  }

  // =====================================================================
  // UIStepper
  // =====================================================================
  console.log('  --- UIStepper ---');
  {
    const stepper = new UIStepper();
    assert('UIStepper 是 UIControl', stepper instanceof UIControl, true);
    assert('默认 value', stepper.value, 0);
    assert('默认 minimumValue', stepper.minimumValue, 0);
    assert('默认 maximumValue', stepper.maximumValue, 100);
    assert('默认 stepValue', stepper.stepValue, 1);
    assert('默认 isContinuous', stepper.isContinuous, true);
    assert('默认 autorepeat', stepper.autorepeat, true);
    assert('默认 wraps', stepper.wraps, false);

    stepper.value = 5;
    assert('value 可写', stepper.value, 5);
    stepper.value = 0.3;
    assert('value 是双精度，0.3 就是 0.3；也不按 stepValue 取整', stepper.value, 0.3);
    stepper.value = 500;
    assert('超过上限：钉在 maximumValue', stepper.value, 100);
    stepper.value = -5;
    assert('低于下限：钉在 minimumValue', stepper.value, 0);
    stepper.wraps = true;
    assert('wraps 可写', stepper.wraps, true);
    stepper.value = 500;
    // Measured: wraps only controls wrapping when the user taps the buttons; values written by code
    // are still clamped
    assert('开了 wraps，程序写超出的值仍然是钉住', stepper.value, 100);
    stepper.wraps = false;
    rejects('value 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      stepper.value = 'many';
    });
    assert('被拒之后原值没动', stepper.value, 100);

    stepper.stepValue = 0.5;
    assert('stepValue 可写', stepper.stepValue, 0.5);
    // Measured: UIKit throws NSInvalidArgumentException here, so it is caught first as a TypeError
    rejects('stepValue = 0', () => { stepper.stepValue = 0; });
    rejects('stepValue 是负数', () => { stepper.stepValue = -1; });
    assert('被拒之后 stepValue 没动', stepper.stepValue, 0.5);

    stepper.maximumValue = 10;
    assert('maximumValue 可写', stepper.maximumValue, 10);
    assert('压低上限，value 跟着被钉下来', stepper.value, 10);
    stepper.minimumValue = -10;
    assert('minimumValue 可写', stepper.minimumValue, -10);
    // Measured: the header says the minimum must be less than the maximum, but it does not raise an
    // error; the maximum is raised to equal the minimum
    stepper.minimumValue = 200;
    assert('下限写得比上限大：上限被抬上来', stepper.maximumValue, 200);
    assert('value 也跟着', stepper.value, 200);

    stepper.autorepeat = false;
    assert('autorepeat 可写', stepper.autorepeat, false);
    stepper.isContinuous = false;
    assert('isContinuous 可写', stepper.isContinuous, false);

    // Measured: these four sets of images read back as null on iOS 27.2 after being written;
    // not bound
    absent(stepper, ['setIncrementImage', 'setDecrementImage', 'setBackgroundImage',
                     'setDividerImage', 'incrementImageForState', 'decrementImageForState',
                     'backgroundImageForState', 'dividerImageForLeftSegmentState']);
  }

  // =====================================================================
  // UISegmentedControl
  // =====================================================================
  console.log('  --- UISegmentedControl ---');
  {
    const empty = new UISegmentedControl();
    assert('UISegmentedControl 是 UIControl', empty instanceof UIControl, true);
    assert('不给分段：numberOfSegments', empty.numberOfSegments, 0);
    assert('默认没有选中的，selectedSegmentIndex 是 -1', empty.selectedSegmentIndex, -1);
    assert('默认 isMomentary', empty.isMomentary, false);
    assert('默认 apportionsSegmentWidthsByContent', empty.apportionsSegmentWidthsByContent, false);
    assert('默认 selectedSegmentTintColor', empty.selectedSegmentTintColor, null);
    assert('给 null 和不给一样', new UISegmentedControl(null).numberOfSegments, 0);
    assert('给空数组也一样', new UISegmentedControl([]).numberOfSegments, 0);

    // Text and images can be mixed; numbers are used as strings
    // @ts-expect-error typed as strings and images only; the runtime converts numbers to strings
    const seg = new UISegmentedControl(['日', '周', star, 5]);
    assert('构造时给四段', seg.numberOfSegments, 4);
    assert('第 0 段的标题', seg.titleForSegmentAtIndex(0), '日');
    assert('图片段没有标题', seg.titleForSegmentAtIndex(2), null);
    assert('图片段的图是给的那个对象', seg.imageForSegmentAtIndex(2) === star, true);
    assert('文字段没有图', seg.imageForSegmentAtIndex(0), null);
    assert('数字转成了字符串', seg.titleForSegmentAtIndex(3), '5');
    assert('构造完没有选中的', seg.selectedSegmentIndex, -1);
    assert('每段默认宽 0（自动）', seg.widthForSegmentAtIndex(0), 0);
    assert('每段默认可用', seg.isEnabledForSegmentAtIndex(0), true);
    const offset0 = seg.contentOffsetForSegmentAtIndex(0);
    assert('contentOffsetForSegmentAtIndex 给的是 CGSize', offset0 instanceof CGSize, true);
    assert('默认偏移是 0, 0', offset0.width + ',' + offset0.height, '0,0');

    rejects('构造时给的不是数组', () => {
      // @ts-expect-error expects an array
      new UISegmentedControl('日周月');
    });
    rejects('数组里有 null', () => {
      // @ts-expect-error each item must be a string or an image
      new UISegmentedControl(['日', null]);
    });
    rejects('数组里有别的原生对象', () => {
      // @ts-expect-error each item must be a string or an image
      new UISegmentedControl([UIColor.redColor]);
    });
    rejects('数组里有普通对象', () => {
      // @ts-expect-error each item must be a string or an image
      new UISegmentedControl([{ title: '日' }]);
    });
    rejects('numberOfSegments 只读', () => {
      // @ts-expect-error read-only
      seg.numberOfSegments = 9;
    });

    // ---- Selection ----
    seg.selectedSegmentIndex = 1;
    assert('selectedSegmentIndex 可写', seg.selectedSegmentIndex, 1);
    seg.selectedSegmentIndex = 2.9;
    assert('下标给小数：向零取整', seg.selectedSegmentIndex, 2);
    seg.selectedSegmentIndex = 1;
    // Measured: UIKit does nothing and raises no error for an out-of-range index; -2 is even stored
    // as is
    rejects('selectedSegmentIndex 越界', () => { seg.selectedSegmentIndex = 4; });
    rejects('selectedSegmentIndex 小于 -1', () => { seg.selectedSegmentIndex = -2; });
    rejects('selectedSegmentIndex 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      seg.selectedSegmentIndex = 'first';
    });
    assert('被拒之后选中的没动', seg.selectedSegmentIndex, 1);
    seg.selectedSegmentIndex = -1;
    assert('写 -1：取消选中', seg.selectedSegmentIndex, -1);
    seg.selectedSegmentIndex = 1;

    // ---- Insertion and removal ----
    seg.insertSegmentWithTitle('年', { atIndex: 0 });
    assert('insertSegmentWithTitle 之后多一段', seg.numberOfSegments, 5);
    assert('插在了第 0 段', seg.titleForSegmentAtIndex(0), '年');
    assert('原来的往后挪', seg.titleForSegmentAtIndex(1), '日');
    assert('在选中的那段前面插入：选中的下标跟着加一', seg.selectedSegmentIndex, 2);
    seg.insertSegmentWithTitle('末', { atIndex: 99, animated: true });
    assert('atIndex 超过段数：插在最后', seg.titleForSegmentAtIndex(seg.numberOfSegments - 1), '末');
    seg.insertSegmentWithImage(circle, { atIndex: 1 });
    assert('insertSegmentWithImage', seg.imageForSegmentAtIndex(1) === circle, true);
    assert('现在七段', seg.numberOfSegments, 7);
    rejects('insertSegmentWithTitle 缺 atIndex', () => {
      // @ts-expect-error atIndex is required
      seg.insertSegmentWithTitle('x', {});
    });
    rejects('atIndex 是负数', () => { seg.insertSegmentWithTitle('x', { atIndex: -1 }); });
    rejects('atIndex 转不出数', () => { seg.insertSegmentWithTitle('x', { atIndex: NaN }); });
    rejects('insertSegmentWithImage 给的不是图', () => {
      // @ts-expect-error expects a UIImage
      seg.insertSegmentWithImage('star.fill', { atIndex: 0 });
    });
    assert('被拒的几次都没插进去', seg.numberOfSegments, 7);

    seg.removeSegmentAtIndex(1);
    assert('removeSegmentAtIndex 之后少一段', seg.numberOfSegments, 6);
    assert('后面的往前补', seg.titleForSegmentAtIndex(1), '日');
    seg.removeSegmentAtIndex(5, { animated: true });
    assert('带 animated 也是当场就少', seg.numberOfSegments, 5);
    // Measured: UIKit does nothing for an out-of-range index
    rejects('removeSegmentAtIndex 越界', () => { seg.removeSegmentAtIndex(5); });
    rejects('removeSegmentAtIndex 是负数', () => { seg.removeSegmentAtIndex(-1); });
    assert('被拒之后段数没动', seg.numberOfSegments, 5);
    // The segments are now 年 日 周 ★ 5, with "周" selected
    assert('选中的还是「周」', seg.titleForSegmentAtIndex(seg.selectedSegmentIndex), '周');
    seg.removeSegmentAtIndex(seg.selectedSegmentIndex);
    // Measured: UIKit reads -2 at this point. The runtime maps every negative number to -1
    assert('删掉选中的那段：变成没有选中的', seg.selectedSegmentIndex, -1);

    // ---- Content of each segment ----
    // The segments are now 年 日 ★ 5
    seg.setTitle('月', { forSegmentAtIndex: 0 });
    assert('setTitle', seg.titleForSegmentAtIndex(0), '月');
    // A segment can have a title or an image, not both (header: can only have image or title,
    // not both)
    seg.setTitle('星', { forSegmentAtIndex: 2 });
    assert('给图片段设标题：标题有了', seg.titleForSegmentAtIndex(2), '星');
    assert('图没了', seg.imageForSegmentAtIndex(2), null);
    seg.setImage(star, { forSegmentAtIndex: 2 });
    assert('给文字段设图：图有了', seg.imageForSegmentAtIndex(2) === star, true);
    assert('标题没了', seg.titleForSegmentAtIndex(2), null);
    seg.setTitle(null, { forSegmentAtIndex: 1 });
    assert('标题写 null', seg.titleForSegmentAtIndex(1), null);
    // @ts-expect-error the type wants a string; the runtime converts it
    seg.setTitle(7, { forSegmentAtIndex: 1 });
    assert('标题给数字：转成字符串', seg.titleForSegmentAtIndex(1), '7');
    seg.setImage(null, { forSegmentAtIndex: 2 });
    assert('图写 null', seg.imageForSegmentAtIndex(2), null);

    seg.setWidth(80, { forSegmentAtIndex: 0 });
    assert('setWidth', seg.widthForSegmentAtIndex(0), 80);
    seg.setWidth(0, { forSegmentAtIndex: 0 });
    assert('宽写回 0：自动', seg.widthForSegmentAtIndex(0), 0);
    seg.setEnabled(false, { forSegmentAtIndex: 0 });
    assert('setEnabled(false)', seg.isEnabledForSegmentAtIndex(0), false);
    assert('别的段不受影响', seg.isEnabledForSegmentAtIndex(1), true);
    seg.setEnabled(true, { forSegmentAtIndex: 0 });
    seg.setContentOffset({ width: 2, height: 3 }, { forSegmentAtIndex: 0 });
    const moved = seg.contentOffsetForSegmentAtIndex(0);
    assert('setContentOffset', moved.width + ',' + moved.height, '2,3');
    seg.setContentOffset(new CGSize(0, 0), { forSegmentAtIndex: 0 });

    // Measured: for an out-of-range index these ten methods make UIKit throw NSRangeException
    rejects('setTitle 下标越界', () => { seg.setTitle('x', { forSegmentAtIndex: 4 }); });
    rejects('setTitle 缺 forSegmentAtIndex', () => {
      // @ts-expect-error forSegmentAtIndex is required
      seg.setTitle('x', {});
    });
    rejects('setImage 下标越界', () => { seg.setImage(star, { forSegmentAtIndex: 4 }); });
    rejects('setImage 给的不是图', () => {
      // @ts-expect-error expects a UIImage
      seg.setImage('star.fill', { forSegmentAtIndex: 0 });
    });
    rejects('setWidth 下标越界', () => { seg.setWidth(10, { forSegmentAtIndex: 4 }); });
    rejects('setWidth 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      seg.setWidth('wide', { forSegmentAtIndex: 0 });
    });
    rejects('setEnabled 下标越界', () => { seg.setEnabled(false, { forSegmentAtIndex: 4 }); });
    rejects('setContentOffset 下标越界', () => {
      seg.setContentOffset({ width: 1, height: 1 }, { forSegmentAtIndex: 4 });
    });
    rejects('setContentOffset 给的不是 size', () => {
      // @ts-expect-error expects { width, height }
      seg.setContentOffset(3, { forSegmentAtIndex: 0 });
    });
    rejects('titleForSegmentAtIndex 越界', () => { seg.titleForSegmentAtIndex(4); });
    rejects('titleForSegmentAtIndex 是负数', () => { seg.titleForSegmentAtIndex(-1); });
    rejects('imageForSegmentAtIndex 越界', () => { seg.imageForSegmentAtIndex(4); });
    rejects('widthForSegmentAtIndex 越界', () => { seg.widthForSegmentAtIndex(4); });
    rejects('isEnabledForSegmentAtIndex 越界', () => { seg.isEnabledForSegmentAtIndex(4); });
    rejects('contentOffsetForSegmentAtIndex 越界', () => { seg.contentOffsetForSegmentAtIndex(4); });
    rejects('下标转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      seg.titleForSegmentAtIndex('first');
    });

    // ---- Switches for the control as a whole ----
    seg.isMomentary = true;
    assert('isMomentary 可写', seg.isMomentary, true);
    seg.isMomentary = false;
    seg.apportionsSegmentWidthsByContent = true;
    assert('apportionsSegmentWidthsByContent 可写', seg.apportionsSegmentWidthsByContent, true);
    seg.selectedSegmentTintColor = UIColor.systemBlueColor;
    assert('selectedSegmentTintColor 可写', seg.selectedSegmentTintColor === UIColor.systemBlueColor, true);
    seg.selectedSegmentTintColor = null;
    assert('selectedSegmentTintColor 写 null', seg.selectedSegmentTintColor, null);

    seg.selectedSegmentIndex = 0;
    seg.removeAllSegments();
    assert('removeAllSegments 之后一段都没有', seg.numberOfSegments, 0);
    assert('也没有选中的了', seg.selectedSegmentIndex, -1);

    // The UIAction group, appearance customization inside navigation bars and text attributes are
    // not bound
    absent(seg, ['insertSegmentWithAction', 'setAction', 'actionForSegmentAtIndex',
                 'segmentIndexForActionIdentifier', 'setBackgroundImage', 'setDividerImage',
                 'setTitleTextAttributes', 'setContentPositionAdjustment',
                 'segmentedControlStyle']);
  }

  // =====================================================================
  // UIPageControl
  // =====================================================================
  console.log('  --- UIPageControl ---');
  {
    const pages = new UIPageControl();
    assert('UIPageControl 是 UIControl', pages instanceof UIControl, true);
    assert('默认 numberOfPages', pages.numberOfPages, 0);
    assert('默认 currentPage', pages.currentPage, 0);
    assert('默认 hidesForSinglePage', pages.hidesForSinglePage, false);
    assert('默认 pageIndicatorTintColor', pages.pageIndicatorTintColor, null);
    assert('默认 currentPageIndicatorTintColor', pages.currentPageIndicatorTintColor, null);
    assert('默认 backgroundStyle', pages.backgroundStyle, 'automatic');
    assert('默认 direction', pages.direction, 'natural');
    assert('默认 interactionState', pages.interactionState, 'none');
    assert('默认 allowsContinuousInteraction', pages.allowsContinuousInteraction, true);
    assert('默认 preferredIndicatorImage', pages.preferredIndicatorImage, null);
    assert('默认 preferredCurrentPageIndicatorImage', pages.preferredCurrentPageIndicatorImage, null);

    pages.currentPage = 3;
    assert('一页都没有时写 currentPage：钉在 0', pages.currentPage, 0);
    pages.numberOfPages = 5;
    assert('numberOfPages 可写', pages.numberOfPages, 5);
    pages.currentPage = 3;
    assert('currentPage 可写', pages.currentPage, 3);
    pages.currentPage = 9;
    assert('超过最后一页：钉在最后一页', pages.currentPage, 4);
    pages.currentPage = -1;
    assert('负的页码：钉在 0', pages.currentPage, 0);
    pages.currentPage = 4;
    pages.numberOfPages = 2;
    assert('页数减少，currentPage 跟着被钉下来', pages.currentPage, 1);
    // Measured: UIKit treats a negative page count as 0. The runtime rejects it, same as
    // gesture counts
    rejects('numberOfPages 是负数', () => { pages.numberOfPages = -3; });
    rejects('numberOfPages 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      pages.numberOfPages = 'many';
    });
    assert('被拒之后页数没动', pages.numberOfPages, 2);
    pages.numberOfPages = 3.7;
    assert('页数给小数：向零取整', pages.numberOfPages, 3);

    pages.hidesForSinglePage = true;
    assert('hidesForSinglePage 可写', pages.hidesForSinglePage, true);
    pages.allowsContinuousInteraction = false;
    assert('allowsContinuousInteraction 可写', pages.allowsContinuousInteraction, false);
    pages.backgroundStyle = 'prominent';
    assert('backgroundStyle 可写', pages.backgroundStyle, 'prominent');
    pages.backgroundStyle = 'minimal';
    assert('backgroundStyle = minimal', pages.backgroundStyle, 'minimal');
    pages.direction = 'topToBottom';
    assert('direction 可写', pages.direction, 'topToBottom');
    let directions = 0;
    for (const d of /** @type {const} */ (['natural', 'leftToRight', 'rightToLeft',
                                            'topToBottom', 'bottomToTop'])) {
      pages.direction = d;
      if (pages.direction === d) directions += 1;
    }
    assert('五个方向都写得进去', directions, 5);
    pages.direction = 'natural';   // The size is measured below, which needs a horizontal layout
    assert('不认识的 backgroundStyle：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      pages.backgroundStyle = 'glass';
    }, () => pages.backgroundStyle), ENUM_IGNORED);
    assert('不认识的 direction：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such direction
      pages.direction = 'up';
    }, () => pages.direction), ENUM_IGNORED);
    rejects('interactionState 只读', () => {
      // @ts-expect-error read-only
      pages.interactionState = 'discrete';
    });

    pages.pageIndicatorTintColor = UIColor.secondaryLabelColor;
    assert('pageIndicatorTintColor 可写', pages.pageIndicatorTintColor === UIColor.secondaryLabelColor, true);
    pages.currentPageIndicatorTintColor = UIColor.systemRedColor;
    assert('currentPageIndicatorTintColor 可写', pages.currentPageIndicatorTintColor === UIColor.systemRedColor, true);
    pages.pageIndicatorTintColor = null;
    pages.currentPageIndicatorTintColor = null;
    assert('两个颜色都能写回 null',
           [pages.pageIndicatorTintColor, pages.currentPageIndicatorTintColor].join(','), ',');

    // ---- Indicator images ----
    pages.preferredIndicatorImage = circle;
    assert('preferredIndicatorImage 原样读回来', pages.preferredIndicatorImage === circle, true);
    pages.preferredCurrentPageIndicatorImage = star;
    assert('preferredCurrentPageIndicatorImage 同上',
           pages.preferredCurrentPageIndicatorImage === star, true);
    rejects('preferredIndicatorImage 给的不是图', () => {
      // @ts-expect-error expects a UIImage
      pages.preferredIndicatorImage = 'circle.fill';
    });
    assert('没单独设过的页：indicatorImageForPage 是 null', pages.indicatorImageForPage(0), null);
    pages.setIndicatorImage(star, { forPage: 1 });
    assert('setIndicatorImage', pages.indicatorImageForPage(1) === star, true);
    assert('别的页不受影响', pages.indicatorImageForPage(0), null);
    pages.setCurrentPageIndicatorImage(circle, { forPage: 1 });
    assert('setCurrentPageIndicatorImage', pages.currentPageIndicatorImageForPage(1) === circle, true);
    // Measured: an out-of-range page makes UIKit throw NSInternalInconsistencyException. The header
    // gives the range as 0..numberOfPages, but the last valid one is actually numberOfPages - 1
    rejects('setIndicatorImage 页码越界', () => { pages.setIndicatorImage(star, { forPage: 3 }); });
    rejects('setIndicatorImage 页码是负数', () => { pages.setIndicatorImage(star, { forPage: -1 }); });
    rejects('setIndicatorImage 缺 forPage', () => {
      // @ts-expect-error forPage is required
      pages.setIndicatorImage(star, {});
    });
    rejects('setIndicatorImage 给的不是图', () => {
      // @ts-expect-error expects a UIImage
      pages.setIndicatorImage('star.fill', { forPage: 0 });
    });
    rejects('indicatorImageForPage 页码越界', () => { pages.indicatorImageForPage(3); });
    rejects('setCurrentPageIndicatorImage 页码越界', () => {
      pages.setCurrentPageIndicatorImage(star, { forPage: 9 });
    });
    rejects('currentPageIndicatorImageForPage 页码越界', () => {
      pages.currentPageIndicatorImageForPage(9);
    });
    pages.setIndicatorImage(null, { forPage: 1 });
    assert('setIndicatorImage(null)：回到默认', pages.indicatorImageForPage(1), null);
    pages.setCurrentPageIndicatorImage(null, { forPage: 1 });
    pages.preferredIndicatorImage = null;
    pages.preferredCurrentPageIndicatorImage = null;
    assert('preferredIndicatorImage 写 null', pages.preferredIndicatorImage, null);

    // ---- How big it needs to be ----
    const three = pages.sizeForNumberOfPages(3);
    assert('sizeForNumberOfPages 给的是 CGSize', three instanceof CGSize, true);
    assert('三页的宽和高都大于 0', three.width > 0 && three.height > 0, true);
    assert('十页比三页宽', pages.sizeForNumberOfPages(10).width > three.width, true);
    // Measured: UIKit throws NSInvalidArgumentException here
    rejects('sizeForNumberOfPages 给负数', () => { pages.sizeForNumberOfPages(-1); });

    // The progress group needs two more classes and a delegate that must answer synchronously; not
    // done. The other two are deprecated
    absent(pages, ['progress', 'defersCurrentPageDisplay', 'updateCurrentPageDisplay']);
  }

  // =====================================================================
  // UIDatePicker
  // =====================================================================
  console.log('  --- UIDatePicker ---');
  {
    const t0 = Date.now();
    const picker = new UIDatePicker();
    assert('UIDatePicker 是 UIControl', picker instanceof UIControl, true);
    assert('默认 datePickerMode', picker.datePickerMode, 'dateAndTime');
    assert('默认 preferredDatePickerStyle', picker.preferredDatePickerStyle, 'automatic');
    // Measured: on iPhone automatic resolves to compact
    assert('默认实际用的样式 datePickerStyle', picker.datePickerStyle, 'compact');
    assert('默认 minimumDate', picker.minimumDate, null);
    assert('默认 maximumDate', picker.maximumDate, null);
    assert('默认 minuteInterval', picker.minuteInterval, 1);
    assert('默认 roundsToMinuteInterval', picker.roundsToMinuteInterval, true);
    assert('不在倒计时模式时 countDownDuration 读出来是 0', picker.countDownDuration, 0);
    const born = picker.date;
    assert('date 读出来是 Date', born instanceof Date, true);
    assert('默认是创建那一刻', Math.abs(born.getTime() - t0) < 5000, true);
    assert('每次读是一个新的 Date 对象', picker.date !== picker.date, true);

    // ---- Date ----
    picker.date = new Date(1700000000123);
    assert('date 可写，毫秒不丢', picker.date.getTime(), 1700000000123);
    picker.setDate(new Date(1700000042500));
    assert('setDate', picker.date.getTime(), 1700000042500);
    picker.setDate(new Date(1700000000000), { animated: true });
    assert('setDate 带 animated：值当场就变', picker.date.getTime(), 1700000000000);
    rejects('date 写 null', () => {
      // @ts-expect-error date is not nullable
      picker.date = null;
    });
    rejects('date 写字符串', () => {
      // @ts-expect-error expects a Date
      picker.date = '2026-01-01';
    });
    rejects('date 写时间戳', () => {
      // @ts-expect-error expects a Date, not a number
      picker.date = 1700000000000;
    });
    rejects('date 写无效的 Date', () => { picker.date = new Date(NaN); });
    rejects('setDate 给的不是 Date', () => {
      // @ts-expect-error expects a Date
      picker.setDate(1700000000000);
    });
    assert('被拒之后日期没动', picker.date.getTime(), 1700000000000);

    const lo = new Date(1700000000000);
    const hi = new Date(1700086400000);
    picker.minimumDate = lo;
    picker.maximumDate = hi;
    assert('minimumDate 可写', picker.minimumDate && picker.minimumDate.getTime(), lo.getTime());
    assert('maximumDate 可写', picker.maximumDate && picker.maximumDate.getTime(), hi.getTime());
    picker.date = new Date(1800000000000);
    assert('晚于 maximumDate：钉在 maximumDate', picker.date.getTime(), hi.getTime());
    picker.date = new Date(1600000000000);
    assert('早于 minimumDate：钉在 minimumDate', picker.date.getTime(), lo.getTime());
    rejects('minimumDate 写字符串', () => {
      // @ts-expect-error expects a Date or null
      picker.minimumDate = 'yesterday';
    });
    rejects('maximumDate 写无效的 Date', () => { picker.maximumDate = new Date(NaN); });
    picker.minimumDate = null;
    picker.maximumDate = null;
    assert('写 null：不限', [picker.minimumDate, picker.maximumDate].join(','), ',');
    // @ts-expect-error the type does not accept undefined; at runtime it is treated as null
    picker.minimumDate = undefined;
    assert('minimumDate 写 undefined：也是不限', picker.minimumDate, null);

    // ---- Minute interval ----
    picker.date = new Date(1700000042500);
    picker.minuteInterval = 15;
    assert('minuteInterval 可写', picker.minuteInterval, 15);
    // Measured: 1700000042500 is 22:14:02.5; after changing to 15-minute steps it becomes 22:00:02
    assert('日期被取整到间隔上', picker.date.getTime(), 1699999202000);
    picker.roundsToMinuteInterval = false;
    assert('roundsToMinuteInterval 可写', picker.roundsToMinuteInterval, false);
    picker.date = new Date(1700000042500);
    assert('关掉取整之后日期写什么是什么', picker.date.getTime(), 1700000042500);
    picker.roundsToMinuteInterval = true;
    // Measured: for an invalid interval UIKit does nothing and raises no error; it still reads back
    // the old value
    rejects('minuteInterval 除不尽 60', () => { picker.minuteInterval = 7; });
    rejects('minuteInterval = 0', () => { picker.minuteInterval = 0; });
    rejects('minuteInterval 超过 30', () => { picker.minuteInterval = 60; });
    rejects('minuteInterval 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      picker.minuteInterval = 'quarter';
    });
    assert('被拒之后间隔没动', picker.minuteInterval, 15);
    picker.minuteInterval = 1;

    // ---- Mode and style ----
    picker.datePickerMode = 'date';
    assert('datePickerMode 可写', picker.datePickerMode, 'date');
    picker.datePickerMode = 'time';
    assert('datePickerMode = time', picker.datePickerMode, 'time');
    assert('不认识的 datePickerMode：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such mode
      picker.datePickerMode = 'week';
    }, () => picker.datePickerMode), ENUM_IGNORED);
    picker.preferredDatePickerStyle = 'wheels';
    assert('preferredDatePickerStyle 可写', picker.preferredDatePickerStyle, 'wheels');
    assert('实际样式跟着变', picker.datePickerStyle, 'wheels');
    picker.preferredDatePickerStyle = 'inline';
    assert('inline', picker.datePickerStyle, 'inline');
    picker.preferredDatePickerStyle = 'compact';
    assert('compact', picker.datePickerStyle, 'compact');
    assert('不认识的 preferredDatePickerStyle：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      picker.preferredDatePickerStyle = 'popup';
    }, () => picker.preferredDatePickerStyle), ENUM_IGNORED);
    rejects('datePickerStyle 只读', () => {
      // @ts-expect-error read-only
      picker.datePickerStyle = 'wheels';
    });

    // Countdown and year-month only have the wheels style. Measured: combined with compact or
    // inline, UIKit throws NSInternalInconsistencyException, regardless of which is written first.
    // The runtime rejects it first
    rejects('compact 样式下切到倒计时', () => { picker.datePickerMode = 'countDownTimer'; });
    rejects('compact 样式下切到年月', () => { picker.datePickerMode = 'yearAndMonth'; });
    assert('被拒之后模式没动', picker.datePickerMode, 'time');
    picker.preferredDatePickerStyle = 'automatic';
    picker.datePickerMode = 'yearAndMonth';
    assert('automatic 样式下切到年月：可以', picker.datePickerMode, 'yearAndMonth');
    assert('实际样式自动落到滚轮', picker.datePickerStyle, 'wheels');
    picker.datePickerMode = 'countDownTimer';
    assert('切到倒计时', picker.datePickerMode, 'countDownTimer');
    assert('实际样式还是滚轮', picker.datePickerStyle, 'wheels');
    rejects('倒计时模式下把样式改成 inline', () => { picker.preferredDatePickerStyle = 'inline'; });
    rejects('倒计时模式下把样式改成 compact', () => { picker.preferredDatePickerStyle = 'compact'; });
    assert('被拒之后样式没动', picker.preferredDatePickerStyle, 'automatic');
    picker.preferredDatePickerStyle = 'wheels';

    // ---- Countdown duration (seconds) ----
    // Measured: in countdown mode it reads 60, not the 0 the header says
    assert('倒计时模式下 countDownDuration 起步是 60 秒', picker.countDownDuration, 60);
    picker.countDownDuration = 125;
    assert('写 125 秒：零头被丢掉，剩整分钟', picker.countDownDuration, 120);
    picker.countDownDuration = 86399;
    assert('上限 23:59', picker.countDownDuration, 86340);
    // Measured: out of range, UIKit raises no error and quietly goes back to 60
    rejects('countDownDuration 超过 23:59', () => { picker.countDownDuration = 86400; });
    rejects('countDownDuration 是负数', () => { picker.countDownDuration = -60; });
    rejects('countDownDuration 转不出数', () => {
      // @ts-expect-error cannot be converted to a number
      picker.countDownDuration = 'an hour';
    });
    assert('被拒之后时长没动', picker.countDownDuration, 86340);
    picker.countDownDuration = 600;
    // Measured: writing the duration in other modes is simply discarded by UIKit (write 300, read
    // back 0). The runtime rejects it
    const other = new UIDatePicker();
    rejects('不在倒计时模式时写 countDownDuration', () => { other.countDownDuration = 300; });

    // How locale, calendar and time zone are represented on the bridge is not decided yet;
    // not bound
    absent(picker, ['locale', 'calendar', 'timeZone']);
  }

  // =====================================================================
  // Put one of each on screen and wait for events
  // =====================================================================
  const host = ctx.section('数值控件（拨一拨）', 272);
  const column = new UIStackView();
  column.axis = 'vertical';
  column.alignment = 'leading';
  column.spacing = 12;
  column.translatesAutoresizingMaskIntoConstraints = false;
  host.addSubview(column);

  const sw = new UISwitch();
  sw.isOn = true;
  const slider = new UISlider();
  slider.maximumValue = 100;
  slider.value = 40;
  const stepper = new UIStepper();
  const seg = new UISegmentedControl(['日', '周', '月']);
  seg.selectedSegmentIndex = 1;
  const pages = new UIPageControl();
  pages.numberOfPages = 5;
  pages.currentPage = 2;
  // The page control's dots are white; they need a background color underneath to be visible
  pages.backgroundStyle = 'prominent';
  const picker = new UIDatePicker();

  /** @type {[string, UIControl][]} */
  const shown = [['UISwitch', sw], ['UISlider', slider], ['UIStepper', stepper],
                 ['UISegmentedControl', seg], ['UIPageControl', pages], ['UIDatePicker', picker]];
  for (const [, control] of shown) column.addArrangedSubview(control);
  NSLayoutConstraint.activateConstraints([
    column.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
    column.trailingAnchor.constraintEqualToAnchor(host.trailingAnchor, { constant: -16 }),
    column.topAnchor.constraintEqualToAnchor(host.topAnchor),
    // A slider has no width of its own; let it fill this column
    slider.widthAnchor.constraintEqualToAnchor(column.widthAnchor),
  ]);

  // Each control counts how many change events it received
  /** @type {Map<UIControl, number>} */
  const changes = new Map();
  /** @type {string[]} */
  const wrongTarget = [];
  for (const [name, control] of shown) {
    changes.set(control, 0);
    control.addEventListener('change', (e) => {
      changes.set(control, (changes.get(control) || 0) + 1);
      if (e.target !== control) wrongTarget.push(name);
    });
  }
  const total = () => [...changes.values()].reduce((a, b) => a + b, 0);

  assert('不认识的事件名：当自定义事件', customEventWorks(sw, 'not-a-real-event'), '收到一次');
  // click is also one of the 16 control events; it can be subscribed and unsubscribed
  const noop = () => {};
  sw.addEventListener('click', noop);
  sw.removeEventListener('click', noop);

  // Changing the value from code does not dispatch change; only a user moving it does. **This
  // expectation was not measured**: it follows UIKit convention (the header says does not send
  // action on setOn:animated: and setValue:animated:)
  sw.isOn = false;
  sw.setOn(true, { animated: false });
  slider.value = 60;
  slider.setValue(40);
  stepper.value = 3;
  seg.selectedSegmentIndex = 2;
  pages.currentPage = 3;
  picker.date = new Date(1700000000000);
  picker.setDate(new Date());

  setTimeout(() => {
    assert('程序改值：六个控件一次 change 都没收到（期望没量过）', total(), 0);

    // Trigger explicitly; this goes through the native sendActionsForControlEvents, proving all six
    // classes are hooked up to UIControl's ready-made subscription
    for (const [, control] of shown) control.sendActionsForControlEvents(['change']);
    /** @param {number} left */
    const wait = (left) => {
      if (total() < shown.length && left > 0) { setTimeout(() => wait(left - 1), 20); return; }
      for (const [name, control] of shown) {
        assert(name + ' 收到主动触发的 change', changes.get(control), 1);
      }
      assert('事件的 target 都是控件自己', wrongTarget.join(','), '');

      // Left for real touches: log one line per change
      sw.addEventListener('change', () => {
        console.log('  ✓ 真实触摸：开关 isOn =', sw.isOn);
      });
      slider.addEventListener('change', () => {
        console.log('  ✓ 真实触摸：滑块 value =', slider.value);
      });
      stepper.addEventListener('change', () => {
        console.log('  ✓ 真实触摸：步进器 value =', stepper.value);
      });
      seg.addEventListener('change', () => {
        console.log('  ✓ 真实触摸：分段选中第', seg.selectedSegmentIndex, '段');
      });
      pages.addEventListener('change', () => {
        console.log('  ✓ 真实触摸：页码 currentPage =', pages.currentPage,
                    '，interactionState =', pages.interactionState);
      });
      picker.addEventListener('change', () => {
        console.log('  ✓ 真实触摸：日期选择器 date =', picker.date.toISOString());
      });
      console.log('  ✓ 屏幕上从上到下：开关、滑块、步进器、分段、页码、日期，等着被拨');
    };
    wait(100);
  }, 300);
}
