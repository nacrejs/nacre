// Milestone 1: end-to-end verification of the HelloWorld screen flow running entirely on the
// 0.1.0 C++ native direct-binding architecture (without legacy color-string compatibility).

/** @param {import("../main.js").StepContext} ctx */
export function stepHelloWorld(ctx) {
  const { assert } = ctx;
  console.log('--- HelloWorld 里程碑（纯原生直绑全链路） ---');

  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  assert('HelloWorld 页面是 UIViewController', page instanceof UIViewController, true);
  assert('页面背景是 UIColor.systemBackgroundColor',
         page.view.backgroundColor === UIColor.systemBackgroundColor, true);

  const label = new UILabel();
  label.text = 'Hello, Nacre';
  label.font = UIFont.systemFontOfSize(28, { weight: 'semibold' });
  label.textColor = UIColor.labelColor;
  label.textAlignment = 'center';
  label.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(label);

  assert('UIFont.systemFontOfSize({ weight }) 生效', label.font instanceof UIFont, true);
  assert('UILabel.textColor 读回 UIColor.labelColor',
         label.textColor === UIColor.labelColor, true);

  const button = UIButton.buttonWithType('system');
  button.setTitle('点我', { forState: ['normal'] });
  button.setTitleColor(UIColor.systemBlueColor, { forState: ['normal'] });
  button.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(button);

  let labelStrRejected = false;
  try {
    // @ts-expect-error 0.1.0 enforces pure UIColor
    label.textColor = '#000000';
  } catch (err) {
    labelStrRejected = err instanceof TypeError;
  }
  assert('UILabel 拒绝颜色字符串', labelStrRejected, true);

  let btnStrRejected = false;
  try {
    // @ts-expect-error 0.1.0 enforces pure UIColor
    button.setTitleColor('#000000', { forState: ['normal'] });
  } catch (err) {
    btnStrRejected = err instanceof TypeError;
  }
  assert('UIButton.setTitleColor 拒绝颜色字符串', btnStrRejected, true);

  let taps = 0;
  button.addEventListener('click', () => {
    taps++;
    label.text = taps === 1 ? '点了 1 次' : '点了 ' + taps + ' 次';
  });

  const safe = page.view.safeAreaLayoutGuide;
  assert('safeAreaLayoutGuide 是 UILayoutGuide', safe instanceof UILayoutGuide, true);
  NSLayoutConstraint.activateConstraints([
    label.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
    label.centerYAnchor.constraintEqualToAnchor(safe.centerYAnchor),
    button.topAnchor.constraintEqualToAnchor(label.bottomAnchor, { constant: 24 }),
    button.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
  ]);

  const host = ctx.section('Milestone 1：HelloWorld 原生直绑演示', 140);
  page.view.frame = new CGRect(0, 0, Math.max(host.bounds.width, 320), 140);
  host.addSubview(page.view);
  page.view.layoutIfNeeded();

  assert('AutoLayout 计算出 label 非零尺寸',
         label.frame.width > 0 && label.frame.height > 0, true);
  assert('AutoLayout 计算出 button 位于 label 下方',
         button.frame.height > 0 && button.frame.y >= label.frame.y + label.frame.height + 23,
         true);

  button.sendActionsForControlEvents(['click']);
  return new Promise((resolve) => {
    setTimeout(() => {
      assert('HelloWorld 按钮 click 第一次更新文案', label.text, '点了 1 次');
      button.sendActionsForControlEvents(['click']);
      setTimeout(() => {
        assert('HelloWorld 按钮 click 第二次更新文案', label.text, '点了 2 次');
        resolve(undefined);
      }, 40);
    }, 40);
  });
}
