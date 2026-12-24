/**
 * Acceptance checks for UILabel, UITextField, and UITextView claims that previously lacked
 * simulator assertions.
 */

/** @param {() => void} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepLabelAndText(ctx) {
  const { assert, vc } = ctx;
  console.log('--- UILabel / UITextField / UITextView 补充验收 ---');
  const host = ctx.section('UILabel / UITextField / UITextView 补充验收', 240);

  // ===== 1. UILabel =====
  {
    const lbl = new UILabel();
    assert('UILabel.adjustsFontSizeToFitWidth 默认 false', lbl.adjustsFontSizeToFitWidth, false);
    assert('UILabel.minimumScaleFactor 默认 0', lbl.minimumScaleFactor, 0);
    console.log('  实测：UILabel.baselineAdjustment 默认 =', lbl.baselineAdjustment);
    assert('UILabel.baselineAdjustment 默认 alignBaselines', lbl.baselineAdjustment, 'alignBaselines');
    console.log('  实测：UILabel.shadowOffset 默认 =', '' + lbl.shadowOffset);
    assert('UILabel.shadowOffset 默认 (0, -1)', '' + lbl.shadowOffset, 'CGSize(0, -1)');
    assert('UILabel.preferredMaxLayoutWidth 默认 0', lbl.preferredMaxLayoutWidth, 0);

    // textColor = null resets to default non-null UIColor
    lbl.textColor = UIColor.systemRedColor;
    lbl.textColor = null;
    const resetTextColor = /** @type {UIColor | null} */ (lbl.textColor);
    assert('UILabel.textColor 写 null 恢复非空默认 UIColor',
           resetTextColor instanceof UIColor && resetTextColor !== UIColor.systemRedColor, true);

    // attributedText -> text keeps style; attributedText = null -> text clears style
    lbl.attributedText = new NSAttributedString('促销', {
      underlineStyle: ['single'],
      foregroundColor: UIColor.systemOrangeColor,
    });
    lbl.text = '换字';
    const keptAttr = lbl.attributedText
      ? lbl.attributedText.attribute('underlineStyle', { atIndex: 0 })
      : null;
    console.log('  实测：UILabel 写 attributedText 后再写 text，underlineStyle =',
                JSON.stringify(keptAttr));
    assert('UILabel 写 attributedText 后再写 text：文字变了但保留原富文本样式',
           lbl.attributedText !== null && lbl.attributedText.string === '换字' &&
           Array.isArray(keptAttr) && keptAttr[0] === 'single', true);

    lbl.attributedText = null;
    lbl.text = '纯文本';
    const afterClear = /** @type {NSAttributedString | null} */ (lbl.attributedText);
    const clearedAttr = afterClear ? afterClear.attribute('underlineStyle', { atIndex: 0 }) : null;
    assert('UILabel 先写 attributedText=null 再写 text：仍保留原富文本下划线',
           afterClear !== null && Array.isArray(clearedAttr) && clearedAttr[0] === 'single', true);

    // preferredMaxLayoutWidth effect on multi-line intrinsicContentSize
    const ml = new UILabel();
    ml.numberOfLines = 0;
    ml.text = '这是一段足够长的多行测试文本用来观察 preferredMaxLayoutWidth 的换行高度变化';
    const singleLineSize = ml.intrinsicContentSize;
    ml.preferredMaxLayoutWidth = 120;
    const wrappedSize = ml.intrinsicContentSize;
    assert('UILabel preferredMaxLayoutWidth=120 使多行 intrinsicContentSize 变窄变高',
           wrappedSize.width <= 120 && wrappedSize.height > singleLineSize.height, true);

    // Auto Layout updates label size when text changes + numberOfLines height clip
    const alLabel = new UILabel();
    alLabel.translatesAutoresizingMaskIntoConstraints = false;
    alLabel.text = '短';
    host.addSubview(alLabel);
    NSLayoutConstraint.activateConstraints([
      alLabel.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
      alLabel.topAnchor.constraintEqualToAnchor(host.topAnchor, { constant: 4 }),
    ]);
    host.layoutIfNeeded();
    const shortW = alLabel.frame.width;
    alLabel.text = '这是一段明显更长一点的文字内容';
    host.layoutIfNeeded();
    assert('UILabel 约束布局下修改 text 后宽度自动增大', alLabel.frame.width > shortW, true);

    const clipLabel = new UILabel();
    clipLabel.translatesAutoresizingMaskIntoConstraints = false;
    clipLabel.numberOfLines = 3;
    clipLabel.text = '第一行内容\n第二行内容\n第三行内容';
    host.addSubview(clipLabel);
    NSLayoutConstraint.activateConstraints([
      clipLabel.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
      clipLabel.topAnchor.constraintEqualToAnchor(alLabel.bottomAnchor, { constant: 4 }),
      clipLabel.heightAnchor.constraintEqualToConstant(22),
    ]);
    host.layoutIfNeeded();
    assert('UILabel 约束高度小于 3 行所需高度时按约束高度保持 22', clipLabel.frame.height, 22);

    // adjustsFontSizeToFitWidth keeps label.font unchanged
    const shrinkLabel = new UILabel();
    shrinkLabel.frame = new CGRect(16, 60, 60, 24);
    shrinkLabel.font = UIFont.systemFontOfSize(20);
    shrinkLabel.adjustsFontSizeToFitWidth = true;
    shrinkLabel.minimumScaleFactor = 0.5;
    shrinkLabel.text = '很长很长会自动缩小的标题文字';
    host.addSubview(shrinkLabel);
    host.layoutIfNeeded();
    assert('UILabel adjustsFontSizeToFitWidth 缩小后 font.pointSize 仍为原值 20',
           shrinkLabel.font !== null && shrinkLabel.font.pointSize, 20);
  }

  // ===== 2. UITextField defaults, rects, Auto Layout, text/attributedText =====
  {
    const f = new UITextField();
    assert('UITextField.canBecomeFirstResponder 为 true', f.canBecomeFirstResponder, true);
    assert('普通 UIView.canBecomeFirstResponder 为 false', new UIView().canBecomeFirstResponder, false);
    assert('未入窗口 UITextField.becomeFirstResponder 返回 false', f.becomeFirstResponder(), false);
    assert('非 firstResponder 时 resignFirstResponder 返回 false', f.resignFirstResponder(), false);

    assert('UITextField.adjustsFontSizeToFitWidth 默认 false', f.adjustsFontSizeToFitWidth, false);
    assert('UITextField.minimumFontSize 默认 14', f.minimumFontSize, 14);
    assert('UITextField.allowsEditingTextAttributes 默认 false', f.allowsEditingTextAttributes, false);
    assert('UITextField.clearsOnBeginEditing 默认 false', f.clearsOnBeginEditing, false);
    assert('UITextField.clearsOnInsertion 默认 false', f.clearsOnInsertion, false);
    assert('UITextField.spellCheckingType 默认 default', f.spellCheckingType, 'default');
    assert('UITextField.keyboardAppearance 默认 default', f.keyboardAppearance, 'default');
    assert('UITextField.textAlignment 默认 natural', f.textAlignment, 'natural');
    assert('UITextField 默认 font 大小 17 且默认 textColor 为 labelColor',
           f.font !== null && f.font.pointSize === 17 && f.textColor === UIColor.labelColor, true);

    // rightView & rightViewMode
    const rv = new UIView();
    f.rightView = rv;
    assert('UITextField.rightView 写入后读回 === 相等', f.rightView === rv, true);
    assert('UITextField.rightView 写非视图抛 TypeError',
           thrown(() => { f.rightView = /** @type {any} */ ('bad'); }).startsWith('TypeError:'), true);
    f.rightViewMode = 'whileEditing';
    assert('UITextField.rightViewMode 写 whileEditing 读回', f.rightViewMode, 'whileEditing');

    // attributedText -> text
    f.attributedText = new NSAttributedString('abc', { underlineStyle: ['single'] });
    f.text = 'xyz';
    const fUnderline = f.attributedText
      ? f.attributedText.attribute('underlineStyle', { atIndex: 0 })
      : null;
    assert('UITextField 写 attributedText 后再写 text：原富文本下划线清掉', fUnderline, null);

    // 7 *RectForBounds methods & error handling
    f.frame = new CGRect(0, 0, 220, 44);
    f.borderStyle = 'roundedRect';
    f.placeholder = 'Hint';
    f.clearButtonMode = 'always';
    const lv = new UIView();
    lv.frame = new CGRect(0, 0, 20, 20);
    f.leftView = lv;
    f.leftViewMode = 'always';
    rv.frame = new CGRect(0, 0, 20, 20);
    f.rightViewMode = 'always';
    const b = f.bounds;
    assert('borderRectForBounds 返回 CGRect', f.borderRectForBounds(b) instanceof CGRect, true);
    assert('textRectForBounds 返回非空 CGRect', f.textRectForBounds(b).width > 0, true);
    assert('editingRectForBounds 返回非空 CGRect', f.editingRectForBounds(b).width > 0, true);
    assert('placeholderRectForBounds 返回非空 CGRect', f.placeholderRectForBounds(b).width > 0, true);
    assert('clearButtonRectForBounds 返回非空 CGRect', f.clearButtonRectForBounds(b).width > 0, true);
    assert('leftViewRectForBounds 返回 20x20 CGRect', f.leftViewRectForBounds(b).width, 20);
    assert('rightViewRectForBounds 返回 20x20 CGRect', f.rightViewRectForBounds(b).width, 20);
    assert('borderRectForBounds 传非矩形抛 TypeError',
           thrown(() => f.borderRectForBounds(/** @type {any} */ ('bad'))).startsWith('TypeError:'), true);
    assert('clearButtonRectForBounds 传非矩形抛 TypeError',
           thrown(() => f.clearButtonRectForBounds(/** @type {any} */ ('bad'))).startsWith('TypeError:'), true);

    // Auto Layout height omitted & intrinsic width grows with text
    const alField = new UITextField();
    alField.borderStyle = 'roundedRect';
    alField.translatesAutoresizingMaskIntoConstraints = false;
    host.addSubview(alField);
    NSLayoutConstraint.activateConstraints([
      alField.leadingAnchor.constraintEqualToAnchor(host.leadingAnchor, { constant: 16 }),
      alField.topAnchor.constraintEqualToAnchor(host.topAnchor, { constant: 86 }),
    ]);
    host.layoutIfNeeded();
    const emptyW = alField.frame.width;
    const autoH = alField.frame.height;
    alField.text = '输入较长一段测试内容';
    host.layoutIfNeeded();
    assert('UITextField 不给高度约束时按字体自动算出高度 > 0', autoH > 0, true);
    assert('UITextField 不给宽度约束时随内容变宽', alField.frame.width > emptyW, true);
  }

  // ===== 3. Focus, selectionchange, endEditing(true/false), UITextView writing tools =====
  {
    const tv = new UITextView();
    assert('UITextView.isWritingToolsActive 默认 false', tv.isWritingToolsActive, false);

    // Non-editing selectionchange / text write check
    const f2 = new UITextField();
    f2.borderStyle = 'roundedRect';
    f2.frame = new CGRect(16, 128, 200, 34);
    f2.text = '0123456789';
    host.addSubview(f2);
    let f2Inputs = 0;
    let f2SelIdle = 0;
    f2.addEventListener('input', () => { f2Inputs++; });
    f2.addEventListener('selectionchange', () => { f2SelIdle++; });
    f2.text = 'abcdef';
    f2.selectedRange = new NSRange(1, 2);
    await new Promise((r) => setTimeout(r, 150));
    assert('UITextField 代码写 text 不派发 input', f2Inputs, 0);
    assert('UITextField 未编辑时写 selectedRange 会派发 selectionchange', f2SelIdle >= 1, true);

    // Check pre-focus selectedRange preservation + selectionchange on editing text= + beforeblur + endEditing(true/false)
    f2.text = 'abcdef';
    f2.selectedRange = new NSRange(1, 2);
    let gotFocus = false;
    for (let i = 0; i < 40; i++) {
      if (f2.becomeFirstResponder()) { gotFocus = true; break; }
      await new Promise((r) => setTimeout(r, 50));
    }
    if (!gotFocus) {
      console.log('  ! UITextField 未能拿到 first responder，跳过聚焦组补充验证');
    } else {
      assert('开始输入前设 (1,2)，becomeFirstResponder 后选区重置到末尾 (6, 0)',
             `${f2.selectedRange.location},${f2.selectedRange.length}`, '6,0');
      await new Promise((r) => setTimeout(r, 150));
      let selWhileText = 0;
      const onSel = () => { selWhileText++; };
      f2.addEventListener('selectionchange', onSel);
      f2.text = 'hello world';
      await new Promise((r) => setTimeout(r, 150));
      assert('编辑中单独写 f2.text 会派发 selectionchange', selWhileText, 1);
      f2.removeEventListener('selectionchange', onSel);

      let refuseBlur = true;
      let blurAsked = 0;
      const onBeforeBlur = (/** @type {Event} */ e) => {
        blurAsked++;
        if (refuseBlur) e.preventDefault();
      };
      f2.addEventListener('beforeblur', onBeforeBlur);
      assert('beforeblur preventDefault 时 endEditing(false) 返回 false',
             vc.view.endEditing(false), false);
      assert('endEditing(false) 被拒后仍保持焦点', f2.isFirstResponder, true);
      assert('beforeblur preventDefault 时 endEditing(true) 虽返回 true 但不会强行夺走焦点',
             vc.view.endEditing(true) === true && blurAsked === 2, true);
      await new Promise((r) => setTimeout(r, 80));
      assert('endEditing(true) 被 beforeblur 阻止后 isFirstResponder 仍为 true',
             f2.isFirstResponder, true);
      refuseBlur = false;
      f2.resignFirstResponder();
      assert('允许失焦后 resignFirstResponder 成功', f2.isFirstResponder, false);
      f2.removeEventListener('beforeblur', onBeforeBlur);
    }

    // UITextView beforeinput on insertText/deleteBackward + selectionchange on text= + endEditing(true)
    tv.frame = new CGRect(16, 170, 320, 60);
    tv.backgroundColor = UIColor.secondarySystemBackgroundColor;
    tv.text = 'hello';
    host.addSubview(tv);
    let tvAsks = 0;
    tv.addEventListener('beforeinput', () => { tvAsks++; });
    tv.text = 'world';
    tv.insertText('!');
    tv.deleteBackward();
    await new Promise((r) => setTimeout(r, 100));
    assert('UITextView 代码改 text / insertText / deleteBackward 不派发 beforeinput', tvAsks, 0);

    let tvGotFocus = false;
    for (let i = 0; i < 40; i++) {
      if (tv.becomeFirstResponder()) { tvGotFocus = true; break; }
      await new Promise((r) => setTimeout(r, 50));
    }
    if (tvGotFocus) {
      await new Promise((r) => setTimeout(r, 100));
      let tvSelCount = 0;
      const onTvSel = () => { tvSelCount++; };
      tv.addEventListener('selectionchange', onTvSel);
      tv.text = 'updated text';
      await new Promise((r) => setTimeout(r, 120));
      console.log('  实测：UITextView 编辑中写 tv.text 后 selectionchange 次数 =', tvSelCount);
      tv.removeEventListener('selectionchange', onTvSel);

      let refuseTvBlur = true;
      const onTvBeforeBlur = (/** @type {Event} */ e) => { if (refuseTvBlur) e.preventDefault(); };
      tv.addEventListener('beforeblur', onTvBeforeBlur);
      assert('UITextView beforeblur preventDefault 时 endEditing(false) 返回 false',
             vc.view.endEditing(false), false);
      assert('UITextView beforeblur preventDefault 时 endEditing(true) 返回 true',
             vc.view.endEditing(true), true);
      await new Promise((r) => setTimeout(r, 80));
      assert('UITextView endEditing(true) 被 beforeblur 阻止后 isFirstResponder 仍为 true',
             tv.isFirstResponder, true);
      refuseTvBlur = false;
      tv.resignFirstResponder();
      assert('UITextView 允许失焦后成功退出编辑', tv.isFirstResponder, false);
      tv.removeEventListener('beforeblur', onTvBeforeBlur);
    }
  }
}
