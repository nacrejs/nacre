// Event trampolines: system callbacks (target-action, delegate methods, notifications) arrive at
// these small objects first, and they do just one thing: pass them on to NacreRuntime to dispatch
// as JS events.
//
// Each keeps only a weak reference back to the runtime and holds no JS function. The code that
// creates them and attaches them to native objects is in the subscription section of
// NacreRuntime.mm.
#import "NacreRuntimeInternal.h"

#import <objc/runtime.h>

#include "Bridge/NacreBridge.h"

using namespace nacre_bridge;

// Trampoline for control events.
//
// The control holds it through an associated object (`addTarget:action:` itself does **not** retain
// the target; the header says "the target is not retained"). It records only an event name and a
// weak reference back to the runtime, and **holds no JS function**. On dispatch it looks up the
// wrapper from the native pointer and goes through the wrapper's own dispatchEvent. So the only
// lifetime question left for callbacks is "is the wrapper alive", which the ownership mirror
// already solves.

@implementation NacreControlTarget
// The two-argument action. **The one-argument version doesn't get the UIEvent**, and the touch
// location can only be taken from it, and only at this moment: the event is dispatched one turn
// later, when the UIEvent is long gone.
- (void)fire:(UIControl*)sender forEvent:(UIEvent*)event {
  [self.runtime emitControlEvent:self.type from:sender event:event];
}
@end

// Change notifications for local storage. Like the two above, it holds only the handle, not JS
// functions.
//
// A notification is used instead of per-key KVO because a single process without App Groups or
// iCloud is fully covered by the notification, while per-key subscription would first need the TODO
// "route subscriptions by event name" solved.
// A boundary to know (in the header's words): this notification **only fires for changes made in
// this process**; changes from other processes and iCloud aren't received. The exact opposite of
// the Web's storage event, which only fires when **another tab** makes the change and not for your
// own.

@implementation NacreDefaultsObserver
- (void)defaultsChanged:(NSNotification*)note {
  NSUserDefaults* d = self.defaults;
  if (d == nil) return;
  [self.runtime emitEvent:@"change" from:d className:"NSUserDefaults" then:nil];
}
@end

// CADisplayLink trampoline (the class is declared in NacreBridge.h because the object-creating
// factory also needs it). It runs once per frame, so it is kept as short as possible: without a
// subscription it returns at once, without even entering emit.
//
// The event **carries three times**, because by the next turn the properties read from the link
// already hold the next frame's values; the test for whether an event carries data is "can that
// information be read back later".
@implementation NacreDisplayLinkTarget
- (void)tick:(CADisplayLink*)sender {
  if (!self.subscribed) return;
  NacreRuntime* runtime = self.runtime;
  CADisplayLink* link = self.link;
  if (runtime == nil || link == nil) return;
  // Seconds, as in ObjC. The lower layer follows native; the upper layer's rAF may switch to
  // milliseconds later
  NSString* json =
      [NSString stringWithFormat:@"{\"timestamp\":%.9f,\"duration\":%.9f,"
                                 @"\"targetTimestamp\":%.9f}",
                                 sender.timestamp, sender.duration,
                                 sender.targetTimestamp];
  [runtime emitEvent:@"tick"
                from:link
           className:"CADisplayLink"
                json:json.UTF8String
          eventClass:"CADisplayLinkEvent"];
}
@end

// Trampoline for modal pages being dismissed. The delegate is attached to the
// presentationController, but events are dispatched to **the presented VC**:
// UIPresentationController is of no other use to JS, and is exposed only to attach a delegate.
//
// The tricky part: the presentationController only exists once presentation starts, so a JS
// subscription made before present can't be installed. The fix is to record the subscription state
// on the VC and install it again at present time.

@implementation NacrePresentationDelegate

- (void)emit:(NSString*)type from:(UIPresentationController*)pc {
  if (![self.types containsObject:type]) return;
  [self.runtime emitEvent:type
                     from:pc.presentedViewController
                className:"UIViewController"
                     then:nil];
}

- (void)presentationControllerWillDismiss:(UIPresentationController*)pc {
  [self emit:@"beforedismiss" from:pc];
}
- (void)presentationControllerDidDismiss:(UIPresentationController*)pc {
  [self emit:@"dismiss" from:pc];
  // For the runtime itself: the user swiped this page away. The JS side uses it to release the "the
  // presenting page holds it" edge
  [self emit:@"@dismissed" from:pc];
}
// The user tried to dismiss but was blocked (isModalInPresentation is on)
- (void)presentationControllerDidAttemptToDismiss:(UIPresentationController*)pc {
  [self emit:@"dismissattempt" from:pc];
}

@end

// Associated object key: event name -> NacreControlTarget
const void* kNacreControlTargetsKey = &kNacreControlTargetsKey;
// Observer for local storage change notifications
const void* kNacreDefaultsObserverKey = &kNacreDefaultsObserverKey;
// Associated object key: UIViewController -> NacrePresentationDelegate.
// Recorded on the VC rather than the presentationController, because the latter only exists once
// presentation happens
const void* kNacrePresentationDelegateKey = &kNacrePresentationDelegateKey;
