// NacreRuntime's internal header: declarations shared among the runtime's own .mm files.
//
// Not for outside use (the public surface is NacreRuntime.h; capability packages get
// NacreExtension.h). It holds two things:
//   - The NacreRuntime methods that dispatch events and manage subscriptions. They are implemented
//     in NacreRuntime.mm, and the event trampolines (NacreEventTrampolines.mm) call them
//   - The class declarations of those trampolines, and the associated-object keys used to attach
//     them to native objects. The subscription code in NacreRuntime.mm creates and looks them up
#import <UIKit/UIKit.h>

#include <string>

#import "NacreRuntime.h"

#include "Bridge/NacreBridge.h"

@interface NacreRuntime ()
- (void)emitControlEvent:(NSString*)type from:(UIControl*)control event:(UIEvent*)event;
- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             then:(dispatch_block_t)completion;
- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             with:(id)payload
    payloadClass:(const char*)payloadClass
      eventClass:(const char* _Nullable)eventClass;
- (void)emitEvent:(NSString*)type
             from:(id)object
        className:(const char*)className
             json:(const std::string&)json
       eventClass:(const char* _Nullable)eventClass;
- (nacre_bridge::NacreSubscribed)setSubscription:(id)object
                   type:(const std::string&)type
                     on:(BOOL)on
                  error:(std::string*)error;
- (nacre_bridge::NacreSubscribed)routeSubscription:(id)object
                     type:(const std::string&)type
                       on:(BOOL)on
                    error:(std::string*)error;
- (void)installPresentationDelegate:(UIViewController*)vc;
@end

@interface NacreControlTarget : NSObject
@property(nonatomic, weak) NacreRuntime* runtime;
@property(nonatomic, copy) NSString* type;
@end

@interface NacreDefaultsObserver : NSObject
@property(nonatomic, weak) NacreRuntime* runtime;
@property(nonatomic, weak) NSUserDefaults* defaults;
@end

@interface NacrePresentationDelegate : NSObject <UIAdaptivePresentationControllerDelegate>
@property(nonatomic, weak) NacreRuntime* runtime;
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

extern const void* kNacreControlTargetsKey;
extern const void* kNacreDefaultsObserverKey;
extern const void* kNacrePresentationDelegateKey;
