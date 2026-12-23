// iOS native symbols. For the rules, see the notes in types/ios.d.ts.
//
// Scroll views, navigation/tab controllers, UILabel, and UIImageView (UIView is in ui-view.d.ts;
// UIWindow is in scene.d.ts).



/**
 * Events that can be listened to on a window. They correspond to changes of isKeyWindow and
 * isHidden.
 */
type UIWindowEventType = 'becomekey' | 'resignkey' | 'becomevisible' | 'becomehidden';

/** The event object for each event name on a window. */
interface UIWindowEventMap extends UIViewEventMap {
  'becomekey': Event;
  'resignkey': Event;
  'becomevisible': Event;
  'becomehidden': Event;
}


/**
 * Options for `UIView.animateWithDuration()`. Pick one of the curves (`curveEaseInOut` if none is
 * given); the rest can be combined.
 *
 * | Value | Meaning |
 * | --- | --- |
 * | `curveEaseInOut` / `curveEaseIn` / `curveEaseOut` / `curveLinear` | The speed curve |
 * | `allowUserInteraction` | The view still responds to touches during the animation (off by default) |
 * | `beginFromCurrentState` | Start from what is on screen now, not where the previous animation ends |
 * | `repeat` | Repeat forever. The returned Promise never fulfills |
 * | `autoreverse` | Play back and forth; use with `repeat` |
 * | `layoutSubviews` | Lay out subviews along with the animation |
 * | `allowAnimatedContent` | Redraw the content on every frame of the animation |
 * | `overrideInheritedDuration` | When nested inside another animation, do not follow its duration |
 * | `overrideInheritedCurve` | When nested inside another animation, do not follow its curve |
 * | `overrideInheritedOptions` | When nested inside another animation, do not follow its options |
 */
type UIViewAnimationOptions =
  | 'layoutSubviews'
  | 'allowUserInteraction'
  | 'beginFromCurrentState'
  | 'repeat'
  | 'autoreverse'
  | 'overrideInheritedDuration'
  | 'overrideInheritedCurve'
  | 'allowAnimatedContent'
  | 'overrideInheritedOptions'
  | 'curveEaseInOut'
  | 'curveEaseIn'
  | 'curveEaseOut'
  | 'curveLinear';
