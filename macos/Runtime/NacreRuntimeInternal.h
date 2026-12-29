// NacreRuntime's internal header: declarations shared among the runtime's own .mm files.
#import <AppKit/AppKit.h>

#include <string>

#import "NacreRuntime.h"
#include "Bridge/NacreBridge.h"

@interface NacreRuntime ()
@property(nonatomic) BOOL terminatesAfterLastWindowClosed;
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
@end

@interface NacreDefaultsObserver : NSObject
@property(nonatomic, weak) NacreRuntime* runtime;
@property(nonatomic, weak) NSUserDefaults* defaults;
@end

extern const void* kNacreDefaultsObserverKey;
