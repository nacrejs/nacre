// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Controls: shared enum aliases and bar items (UIControl / UIButton are in control-core.d.ts).

/** Control states. A bitmask, so it reads as an array; `['normal']` when none is set. */
type UIControlStateName =
  | 'normal' | 'highlighted' | 'disabled' | 'selected' | 'focused';

type UIControlContentHorizontalAlignment =
  | 'center' | 'left' | 'right' | 'fill' | 'leading' | 'trailing';

type UIControlContentVerticalAlignment = 'center' | 'top' | 'bottom' | 'fill';

/**
 * The button's appearance type. plain is tvOS-only and roundedRect is an alias of system; neither
 * is included.
 */
type UIButtonType =
  | 'custom' | 'system'
  | 'detailDisclosure' | 'infoLight' | 'infoDark' | 'contactAdd' | 'close';

/** The button's semantic role, which affects the colors the system gives it. */
type UIButtonRole = 'normal' | 'primary' | 'cancel' | 'destructive';
