---
type: reference
native: android.view.View
status: partial
---

# `View`

**`View`** is the base class of everything on the screen: a rectangular area that takes a position in an activity, can have a background, and can receive touches. Text, images, input fields, and containers are all subclasses of `View`, and they all have the members on this page.

`new View()` itself is an empty rectangle with no content. Use it for color blocks, dividers, spacing, and tap areas.

A view is created [free](native-classes.md#a-view-is-created-free): it doesn't belong to any activity and can't be seen on the screen. It is shown once you put it into an activity's tree (write it as the activity's [`contentView`](activity/contentview.md), or add it to a container that is already in an activity). Members fall into four kinds, which behave differently while the view is free:

- **State** (padding, background, `layout`, and so on): can be written while free, the value you write is read back as is, and it takes effect once the view is put into an activity.
- **Layout value** (layout results such as `frame` and `locationInWindow`): `null` while free.
- **Action** (`focus()`, `performClick()`, and so on): throws `InvalidStateError` while free.
- **Event**: you can add listeners while free, and they start receiving events once the view is put into an activity.

For details, see [Native classes](native-classes.md#the-four-kinds-of-members).

**Inheritance**: `EventTarget` → `View`

Subclasses: [`ViewGroup`](view-group.md) ([`LinearLayout`](linear-layout.md), [`FrameLayout`](frame-layout.md), [`ConstraintLayout`](constraint-layout.md)), [`TextView`](text-view.md) ([`EditText`](edit-text.md)), [`ImageView`](image-view.md), [`ScrollView`](scroll-view.md), [`HorizontalScrollView`](horizontal-scroll-view.md), [`RecyclerView`](recycler-view.md), [`WebView`](web-view.md).

To learn how to create views, build them into a tree, and put them into an activity, see the guide [Placing views on the screen](../guides/views.md).

## Constructor

[`View()`](view/constructor.md)

Creates a free, empty view. Takes no parameters.

## Instance properties

All lengths are in [dp](units.md).

Tree and activity:

| Property | Description |
| --- | --- |
| [`activity`](view/activity.md) <small>read-only</small> | The activity the view is in; `null` while free |
| [`parent`](view/parent.md) <small>read-only</small> | The parent view; `null` if there is none |

Size and position:

| Property | Description |
| --- | --- |
| [`layout`](view/layout.md) | The size the view wants in its parent, margin, weight, which side it sticks to, constraints |
| [`paddingTop`](view/paddingtop.md) | Top padding |
| [`paddingBottom`](view/paddingbottom.md) | Bottom padding |
| [`paddingStart`](view/paddingstart.md) | Padding on the start side (the left in left-to-right languages) |
| [`paddingEnd`](view/paddingend.md) | Padding on the end side (the right in left-to-right languages) |
| [`minimumWidth`](view/minimumwidth.md) | Minimum width |
| [`minimumHeight`](view/minimumheight.md) | Minimum height |
| [`frame`](view/frame.md) <small>read-only</small> | Position and size relative to the parent after layout |
| [`locationInWindow`](view/locationinwindow.md) <small>read-only</small> | Position in the window |
| [`locationOnScreen`](view/locationonscreen.md) <small>read-only</small> | Position on the screen |

Appearance:

| Property | Description |
| --- | --- |
| [`background`](view/background.md) | A `Drawable` drawn behind the content |
| [`foreground`](view/foreground.md) | A `Drawable` drawn on top of the content |
| [`alpha`](view/alpha.md) | Opacity, 0–1 |
| [`visibility`](view/visibility.md) | Shown, hidden but still taking space, or hidden and taking no space |
| [`elevation`](view/elevation.md) | How high the view is above its parent; casts a shadow following its outline |
| [`outlineProvider`](view/outlineprovider.md) | Where the outline comes from |
| [`clipToOutline`](view/cliptooutline.md) | Whether the content is clipped to the outline (for rounded corners, for example) |
| [`outlineAmbientShadowColor`](view/outlineambientshadowcolor.md) | Color of the part of the shadow that spreads around |
| [`outlineSpotShadowColor`](view/outlinespotshadowcolor.md) | Color of the directional part of the shadow |
| [`renderEffect`](view/rendereffect.md) | An effect applied to the whole view, such as blur. Android 12 and later only |
| [`clipBounds`](view/clipbounds.md) | Only draw what is inside this rectangle |
| [`textAlignment`](view/textalignment.md) | How text is aligned |

Direction (for languages written right to left):

| Property | Description |
| --- | --- |
| [`layoutDirection`](view/layoutdirection.md) | Which direction to lay out in: left to right or right to left |
| [`textDirection`](view/textdirection.md) | Which direction a run of text goes in |

Transforms (they don't change the laid-out position, only where the view is drawn):

| Property | Description |
| --- | --- |
| [`translationX`](view/translationx.md) | How far to move right |
| [`translationY`](view/translationy.md) | How far to move down |
| [`translationZ`](view/translationz.md) | How much higher to lift it on top of `elevation` |
| [`scaleX`](view/scalex.md) | Horizontal scale |
| [`scaleY`](view/scaley.md) | Vertical scale |
| [`rotation`](view/rotation.md) | Rotation in the screen plane, in degrees |
| [`rotationX`](view/rotationx.md) | Rotation around the horizontal axis, in degrees |
| [`rotationY`](view/rotationy.md) | Rotation around the vertical axis, in degrees |
| [`pivot`](view/pivot.md) | The center of scaling and rotation |
| [`cameraDistance`](view/cameradistance.md) | How far the camera is from the view when it rotates around an axis |

Touch:

| Property | Description |
| --- | --- |
| [`isEnabled`](view/isenabled.md) | Whether the view is enabled. A disabled view receives no touches or clicks |
| [`allowClickWhenDisabled`](view/allowclickwhendisabled.md) | Whether it can still be tapped while disabled. Android 12 and later only |
| [`isClickable`](view/isclickable.md) | Whether it can be tapped |
| [`isLongClickable`](view/islongclickable.md) | Whether it can be long-pressed |
| [`isPressed`](view/ispressed.md) | Whether it is in the pressed state |
| [`isSelected`](view/isselected.md) | Whether it is the selected one (the tab of the current page). Writing it on a parent changes the children too |
| [`disallowsParentIntercept`](view/disallowsparentintercept.md) | Stops a parent view (a scroll view, for example) from taking the gesture away |
| [`filterTouchesWhenObscured`](view/filtertoucheswhenobscured.md) | Drops touches while another window covers it |
| [`systemGestureExclusionRects`](view/systemgestureexclusionrects.md) | Where a swipe in from the screen edge goes to the view instead of being the back gesture |
| [`isHapticFeedbackEnabled`](view/ishapticfeedbackenabled.md) | Whether the system vibrates for it (on a long press, for example) |
| [`isSoundEffectsEnabled`](view/issoundeffectsenabled.md) | Whether a click sound plays on a click |

Screen:

| Property | Description |
| --- | --- |
| [`keepScreenOn`](view/keepscreenon.md) | While this view is showing, the screen doesn't turn off by itself |
| [`contentSensitivity`](view/contentsensitivity.md) | Whether the content is sensitive: hidden or not while the screen is shared or recorded. Android 15 and later only |

Focus:

| Property | Description |
| --- | --- |
| [`focusable`](view/focusable.md) | Whether it can take focus |
| [`isFocused`](view/isfocused.md) <small>read-only</small> | Whether it has focus now; `null` while free |

Receiving content (pasting, images from the keyboard, drag and drop):

| Property | Description |
| --- | --- |
| [`receiveContentMimeTypes`](view/receivecontentmimetypes.md) | Which types of content it takes beyond what it handles itself, such as images. Android 12 and later only |

Scrolling:

| Property | Description |
| --- | --- |
| [`scrollX`](view/scrollx.md) | Horizontal scroll position |
| [`scrollY`](view/scrolly.md) | Vertical scroll position |
| [`overScrollMode`](view/overscrollmode.md) | Whether the content can still be pulled past the end |
| [`isNestedScrollingEnabled`](view/isnestedscrollingenabled.md) | Whether it takes part in nested scrolling with its parent |

Scroll bars and fading edges:

| Property | Description |
| --- | --- |
| [`isVerticalScrollBarEnabled`](view/isverticalscrollbarenabled.md) | Show the vertical scroll bar |
| [`isHorizontalScrollBarEnabled`](view/ishorizontalscrollbarenabled.md) | Show the horizontal scroll bar |
| [`isScrollbarFadingEnabled`](view/isscrollbarfadingenabled.md) | Whether the scroll bars fade out when not scrolling |
| [`scrollBarFadeDuration`](view/scrollbarfadeduration.md) | How long the scroll bars take to fade out, in milliseconds |
| [`scrollBarDefaultDelayBeforeFade`](view/scrollbardefaultdelaybeforefade.md) | How long after scrolling stops the fade starts, in milliseconds |
| [`scrollBarSize`](view/scrollbarsize.md) | Thickness of the scroll bars |
| [`scrollBarStyle`](view/scrollbarstyle.md) | Whether scroll bars are drawn inside or outside the padding |
| [`verticalScrollbarPosition`](view/verticalscrollbarposition.md) | Which side the vertical scroll bar is on |
| [`verticalScrollbarThumbDrawable`](view/verticalscrollbarthumbdrawable.md) | The thumb of the vertical scroll bar |
| [`verticalScrollbarTrackDrawable`](view/verticalscrollbartrackdrawable.md) | The track of the vertical scroll bar |
| [`horizontalScrollbarThumbDrawable`](view/horizontalscrollbarthumbdrawable.md) | The thumb of the horizontal scroll bar |
| [`horizontalScrollbarTrackDrawable`](view/horizontalscrollbartrackdrawable.md) | The track of the horizontal scroll bar |
| [`scrollIndicators`](view/scrollindicators.md) | Draws a thin line on an edge when the content can still scroll that way |
| [`isVerticalFadingEdgeEnabled`](view/isverticalfadingedgeenabled.md) | Fade the content at the top and bottom edges |
| [`isHorizontalFadingEdgeEnabled`](view/ishorizontalfadingedgeenabled.md) | Fade the content at the left and right edges |
| [`fadingEdgeLength`](view/fadingedgelength.md) | How long the faded section is |

Accessibility (what a screen reader says and how):

| Property | Description |
| --- | --- |
| [`contentDescription`](view/contentdescription.md) | The name the screen reader says: what it is |
| [`stateDescription`](view/statedescription.md) | Text for the state, said after the name |
| [`tooltipText`](view/tooltiptext.md) | A line of hint shown on a long press |
| [`accessibilityPaneTitle`](view/accessibilitypanetitle.md) | The title of an overlay or panel; the screen reader says it when the pane appears |
| [`isAccessibilityHeading`](view/isaccessibilityheading.md) | Mark it as a heading, so screen reader users can jump by heading |
| [`isScreenReaderFocusable`](view/isscreenreaderfocusable.md) | The screen reader treats it as a whole and stops on it to read |
| [`importantForAccessibility`](view/importantforaccessibility.md) | Whether the screen reader stops on it, and whether it can see what is inside |
| [`accessibilityLiveRegion`](view/accessibilityliveregion.md) | Whether the screen reader speaks on its own when the content changes |
| [`accessibilityDataSensitive`](view/accessibilitydatasensitive.md) | Hide it from other accessibility services. Android 14 and later only |
| [`labelFor`](view/labelfor.md) | Which view (an input field, for example) it is the label of |
| [`accessibilityTraversalBefore`](view/accessibilitytraversalbefore.md) | The screen reader reads it first, then that view |
| [`accessibilityTraversalAfter`](view/accessibilitytraversalafter.md) | The screen reader reads that view first, then it |
| [`accessibilityRole`](view/accessibilityrole.md) | What the screen reader treats it as: a button, a switch, a checkbox… |
| [`accessibilityRoleDescription`](view/accessibilityroledescription.md) | The word the screen reader uses for what it is: tab, link… |
| [`accessibilityChecked`](view/accessibilitychecked.md) | The checked state the screen reader says |
| [`accessibilityExpanded`](view/accessibilityexpanded.md) | The expanded state the screen reader says. Android 16 and later only |
| [`accessibilityRangeInfo`](view/accessibilityrangeinfo.md) | The value and limits of a slider or progress bar |
| [`accessibilityCollectionInfo`](view/accessibilitycollectioninfo.md) | How many rows and columns the list or table of views inside it has |
| [`accessibilityCollectionItemInfo`](view/accessibilitycollectioniteminfo.md) | Which row and column of a list or table it is in |
| [`accessibilityActions`](view/accessibilityactions.md) | Which actions the screen reader offers on it |
| [`isAccessibilityFocused`](view/isaccessibilityfocused.md) <small>read-only</small> | Whether the screen reader's focus is on it now; `null` while free |

Autofill (how services such as password managers recognize a form):

| Property | Description |
| --- | --- |
| [`autofillHints`](view/autofillhints.md) | Tells the autofill service what this view holds: a username, a password, an email address… |
| [`importantForAutofill`](view/importantforautofill.md) | Whether the autofill service looks at it, and at the views inside it |

## Instance methods

| Method | Description |
| --- | --- |
| [`measure()`](view/measure.md) | Measures how large the view needs to be under the given conditions |
| [`animate()`](view/animate.md) | Animates several properties to new values; returns a `Promise` |
| [`focus()`](view/focus.md) | Takes focus |
| [`blur()`](view/blur.md) | Gives up focus |
| [`findFocus()`](view/findfocus.md) | Finds the focused JS view in this view's subtree |
| [`requestDisallowInterceptTouchEvent()`](view/requestdisallowintercepttouchevent.md) | Dynamically asks ancestors whether to stop intercepting the ongoing gesture |
| [`canScroll()`](view/canscroll.md) | Whether it can still scroll in a direction |
| [`performClick()`](view/performclick.md) | Taps it from code |
| [`performLongClick()`](view/performlongclick.md) | Long-presses it from code |
| [`performHapticFeedback()`](view/performhapticfeedback.md) | Vibrates once |
| [`playSoundEffect()`](view/playsoundeffect.md) | Plays one of the system's sound effects, such as the click sound |
| [`performAccessibilityAction()`](view/performaccessibilityaction.md) | Performs a screen reader action from code |
| [`performReceiveContent()`](view/performreceivecontent.md) | Hands it a piece of content from code, the same as the user pasting. Android 12 and later only |

Inherited from [`EventTarget`](event-target.md): [`addEventListener()`](event-target/addeventlistener.md), [`removeEventListener()`](event-target/removeeventlistener.md), [`dispatchEvent()`](event-target/dispatchevent.md).

## Events

Listen with `addEventListener()`.

| Event | When it is dispatched |
| --- | --- |
| [`click`](view/click-event.md) | The user tapped the view |
| [`longclick`](view/longclick-event.md) | The user long-pressed the view |
| [`touchstart`](view/touchstart-event.md) | A finger went down on the view. The event is a [`MotionEvent`](motion-event.md) |
| [`touchmove`](view/touchmove-event.md) | The finger moved |
| [`touchend`](view/touchend-event.md) | The finger lifted |
| [`touchcancel`](view/touchcancel-event.md) | The gesture was taken away (by a scrolling parent view, for example) |
| [`focus`](view/focus-event.md) | It got focus |
| [`blur`](view/blur-event.md) | It lost focus |
| [`receivecontent`](view/receivecontent-event.md) | It received a piece of content: pasting, an image from the keyboard, drag and drop. The event is a [`ReceiveContentEvent`](receive-content-event.md) |
| [`layoutchange`](view/layoutchange-event.md) | After layout, the position or size changed |
| [`scroll`](view/scroll-event.md) | The scroll position changed |
| [`accessibilityaction`](view/accessibilityaction-event.md) | A screen reader user performed an action on it. The event is an [`AccessibilityActionEvent`](accessibility-action-event.md) |
| [`accessibilityfocus`](view/accessibilityfocus-event.md) | The screen reader's focus moved onto it |
| [`accessibilityblur`](view/accessibilityblur-event.md) | The screen reader's focus left it |

An unrecognized event name doesn't throw an error; it is treated as a custom event, dispatched with `dispatchEvent()`.

## Examples

### A color block and a divider

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  const header = new View();
  header.layout = { width: 'matchParent', height: 120 };
  header.background = new ColorDrawable('#1e88e5');

  const divider = new View();
  divider.layout = { width: 'matchParent', height: 1, margin: { top: 16 } };
  divider.background = new ColorDrawable('#e0e0e0');

  root.addView(header);
  root.addView(divider);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**Effect**: Below the status bar is a blue block as wide as the screen and 120 dp high, and 16 dp below it is a light gray line 1 dp high.

### A tappable area

```js
const card = new FrameLayout();
card.paddingTop = 16;
card.paddingBottom = 16;
card.paddingStart = 16;
card.paddingEnd = 16;
card.background = new ColorDrawable('#f5f5f5');
const title = new TextView();
title.text = 'Account and security';
card.addView(title);
card.addEventListener('click', () => {
  console.log('Open Account and security');
});
```

**Effect**: After `card` is put into an activity, tapping the card, including the 16 dp of padding around it, prints "Open Account and security" to the console. Tapping on the text also counts as tapping the card: `title` has no `click` listener, so the tap goes to the card.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new View(context)` | `new View()` |
| `view.setPaddingRelative(16, 8, 16, 8)` (pixels) | `view.paddingStart = 16; view.paddingTop = 8; …` (dp) |
| `view.setLayoutParams(new LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))` | `view.layout = { width: 'matchParent', height: 'wrapContent' }` |
| `view.getLeft()`, `getTop()`, `getWidth()`, `getHeight()` | `view.frame` |
| `view.getLocationInWindow(xy)` | `view.locationInWindow` |
| `view.setVisibility(View.GONE)` | `view.visibility = 'gone'` |
| `view.setBackgroundColor(Color.parseColor("#1e88e5"))` | `view.background = new ColorDrawable('#1e88e5')` |
| `view.setOnClickListener(listener)` | `view.addEventListener('click', listener)` |
| `view.addOnLayoutChangeListener(listener)` | `view.addEventListener('layoutchange', listener)` |
| `view.setKeepScreenOn(true)` | `view.keepScreenOn = true` |
| `view.setAutofillHints(View.AUTOFILL_HINT_PASSWORD)` | `view.autofillHints = ['password']` |
| `view.setOnReceiveContentListener(mimeTypes, listener)` | `view.receiveContentMimeTypes = mimeTypes`, plus `view.addEventListener('receivecontent', listener)` |
| `view.setLayoutDirection(View.LAYOUT_DIRECTION_RTL)` | `view.layoutDirection = 'rtl'` |
| `view.setClipBounds(new Rect(0, 0, 200, 100))` (pixels) | `view.clipBounds = { x: 0, y: 0, width: 200, height: 100 }` (dp) |
| `view.getParent()` | `view.parent` |
| `view.getContext()` | `view.activity` |
| `view.setId(…)`, `findViewById(…)` | Hold on to the JS object directly |

- In Java, creating a view requires passing an activity; here `new` takes no parameters, and the view belongs to whichever activity's tree you put it in.
- All lengths are dp, not pixels.
- Horizontally there are only start and end, no left and right: `setPadding()` becomes the four `padding*` properties.
- Java's getter and setter are merged into one property: `setAlpha()` / `getAlpha()` is `alpha`.

## See also

- [Placing views on the screen](../guides/views.md): create views, build a tree, put it into an activity, hide and remove
- [Laying out with layout containers](../guides/layouts.md): `LinearLayout`, `FrameLayout`, `ConstraintLayout`
- [Native classes](native-classes.md): free and attached, the four kinds of members, inheritance
- [Units](units.md): dp
