// UIView handwritten extensions (blocks, collections, anchors, overloads) on top of NacreUiViewGen.mm.
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    anchorOf,
    callWithBlock,
    disown,
    extendNativePrototype,
    gestureViewOf,
    has,
    nativeCall,
    nativeCallObject,
    nativeCallObjectArray,
    nativeClassCallValue,
    nativeGetObjectArray,
    ownAll,
    ownOne,
    registerBlock,
    releaseBlock,
    structArg,
    superviewOf,
    toInteger,
    toNumber,
    toNumberOrName,
    toPoint,
    toRect,
    toSize,
  } = ctx;

  const UIView = globalThis.UIView;

  UIView.animateWithDuration = function animateWithDuration(duration, options) {
    const seconds = toNumber(duration, 'duration');
    if (seconds < 0) throw new RangeError('duration must be a non-negative number');
    const o = options === undefined || options === null ? {} : options;
    if (typeof o.animations !== 'function') {
      throw new TypeError('UIView.animateWithDuration: animations must be a function');
    }
    const delay = has(o, 'delay') ? toNumber(o.delay, 'delay') : 0;
    if (has(o, 'options') && !Array.isArray(o.options)) {
      throw new TypeError('options must be an array of option names');
    }
    const names = has(o, 'options') ? o.options.map((name) => String(name)) : [];
    const damped = has(o, 'usingSpringWithDamping');
    const pushed = has(o, 'initialSpringVelocity');
    if (damped !== pushed) {
      throw new TypeError(
        'usingSpringWithDamping and initialSpringVelocity must be given together');
    }
    let settle;
    const finished = new Promise((resolve) => { settle = resolve; });
    const completion = registerBlock((done) => settle(done === true), true);
    try {
      callWithBlock(o.animations, (block) => {
        if (damped) {
          nativeClassCallValue(
            'UIView',
            'animateWithDuration:delay:usingSpringWithDamping:initialSpringVelocity:' +
            'options:animations:completion:',
            [seconds, delay, toNumber(o.usingSpringWithDamping, 'usingSpringWithDamping'),
             toNumber(o.initialSpringVelocity, 'initialSpringVelocity'), names, block,
             completion]);
        } else {
          nativeClassCallValue(
            'UIView', 'animateWithDuration:delay:options:animations:completion:',
            [seconds, delay, names, block, completion]);
        }
      });
    } catch (err) {
      releaseBlock(completion);
      throw err;
    }
    return finished;
  };

  UIView.performWithoutAnimation = function performWithoutAnimation(actions) {
    if (typeof actions !== 'function') {
      throw new TypeError('UIView.performWithoutAnimation: actions must be a function');
    }
    callWithBlock(actions, (block) => {
      nativeClassCallValue('UIView', 'performWithoutAnimation:', [block]);
    });
  };

  extendNativePrototype(UIView, class {
    convertPoint(point, options) {
      const p = structArg(point, POINT_FIELDS, 'convertPoint');
      const o = options || {};
      if (has(o, 'toView')) return toPoint(nativeCall(this, 'convertPoint:toView:', [p, o.toView]));
      if (has(o, 'fromView')) return toPoint(nativeCall(this, 'convertPoint:fromView:', [p, o.fromView]));
      throw new TypeError('convertPoint needs { toView } or { fromView }');
    }
    convertRect(rect, options) {
      const r = structArg(rect, RECT_FIELDS, 'convertRect');
      const o = options || {};
      if (has(o, 'toView')) return toRect(nativeCall(this, 'convertRect:toView:', [r, o.toView]));
      if (has(o, 'fromView')) return toRect(nativeCall(this, 'convertRect:fromView:', [r, o.fromView]));
      throw new TypeError('convertRect needs { toView } or { fromView }');
    }
    hitTest(point) {
      return nativeCallObject(this, 'hitTest:withEvent:',
                              [structArg(point, POINT_FIELDS, 'hitTest')]);
    }

    get subviews() {
      return ownAll(this, 'subviews', nativeGetObjectArray(this, 'subviews'));
    }
    addSubview(view) {
      const from = superviewOf(view);
      nativeCall(this, 'addSubview:', [view]);
      disown(from, 'subviews', view);
      ownOne(this, 'subviews', view);
    }
    insertSubview(view, options) {
      const o = options || {};
      const from = superviewOf(view);
      if (has(o, 'atIndex')) {
        nativeCall(this, 'insertSubview:atIndex:', [view, toInteger(o.atIndex, 'atIndex')]);
      } else if (has(o, 'belowSubview')) {
        nativeCall(this, 'insertSubview:belowSubview:', [view, o.belowSubview]);
      } else if (has(o, 'aboveSubview')) {
        nativeCall(this, 'insertSubview:aboveSubview:', [view, o.aboveSubview]);
      } else {
        throw new TypeError(
          'insertSubview needs one of { atIndex } / { belowSubview } / { aboveSubview }');
      }
      disown(from, 'subviews', view);
      ownOne(this, 'subviews', view);
    }
    removeFromSuperview() {
      const from = superviewOf(this);
      nativeCall(this, 'removeFromSuperview', []);
      disown(from, 'subviews', this);
    }

    get leadingAnchor() { return anchorOf(this, 'leadingAnchor'); }
    get trailingAnchor() { return anchorOf(this, 'trailingAnchor'); }
    get leftAnchor() { return anchorOf(this, 'leftAnchor'); }
    get rightAnchor() { return anchorOf(this, 'rightAnchor'); }
    get topAnchor() { return anchorOf(this, 'topAnchor'); }
    get bottomAnchor() { return anchorOf(this, 'bottomAnchor'); }
    get widthAnchor() { return anchorOf(this, 'widthAnchor'); }
    get heightAnchor() { return anchorOf(this, 'heightAnchor'); }
    get centerXAnchor() { return anchorOf(this, 'centerXAnchor'); }
    get centerYAnchor() { return anchorOf(this, 'centerYAnchor'); }
    get firstBaselineAnchor() { return anchorOf(this, 'firstBaselineAnchor'); }
    get lastBaselineAnchor() { return anchorOf(this, 'lastBaselineAnchor'); }

    get constraints() {
      return ownAll(this, 'constraints', nativeGetObjectArray(this, 'constraints'));
    }
    get layoutGuides() {
      return ownAll(this, 'layoutGuides', nativeGetObjectArray(this, 'layoutGuides'));
    }
    addLayoutGuide(guide) {
      nativeCall(this, 'addLayoutGuide:', [guide]);
      ownOne(this, 'layoutGuides', guide);
    }
    removeLayoutGuide(guide) {
      nativeCall(this, 'removeLayoutGuide:', [guide]);
      disown(this, 'layoutGuides', guide);
    }

    contentHuggingPriorityForAxis(axis) {
      return nativeCall(this, 'contentHuggingPriorityForAxis:', [axis]);
    }
    setContentHuggingPriority(priority, options) {
      const o = options || {};
      if (!(has(o, 'forAxis'))) {
        throw new TypeError('setContentHuggingPriority needs { forAxis }');
      }
      nativeCall(this, 'setContentHuggingPriority:forAxis:',
                 [toNumberOrName(priority, 'priority'), o.forAxis]);
    }
    contentCompressionResistancePriorityForAxis(axis) {
      return nativeCall(this, 'contentCompressionResistancePriorityForAxis:', [axis]);
    }
    setContentCompressionResistancePriority(priority, options) {
      const o = options || {};
      if (!(has(o, 'forAxis'))) {
        throw new TypeError('setContentCompressionResistancePriority needs { forAxis }');
      }
      nativeCall(this, 'setContentCompressionResistancePriority:forAxis:',
                 [toNumberOrName(priority, 'priority'), o.forAxis]);
    }

    systemLayoutSizeFittingSize(size, options) {
      const target = structArg(size, SIZE_FIELDS, 'systemLayoutSizeFittingSize');
      const o = options || {};
      if (has(o, 'withHorizontalFittingPriority') || has(o, 'verticalFittingPriority')) {
        return toSize(nativeCall(
          this,
          'systemLayoutSizeFittingSize:withHorizontalFittingPriority:verticalFittingPriority:',
          [target, o.withHorizontalFittingPriority, o.verticalFittingPriority]));
      }
      return toSize(nativeCall(this, 'systemLayoutSizeFittingSize:', [target]));
    }

    constraintsAffectingLayoutForAxis(axis) {
      return nativeCallObjectArray(this, 'constraintsAffectingLayoutForAxis:', [axis]);
    }
  });
})
