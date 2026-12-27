// Network requests: all of fetch's state and logic on the native side.
//
// It owns the session, the request records and the two queues itself; NacreRuntime does only three
// things: create one at startup, forward the four calls from the engine to it, and have it
// invalidate on teardown. The threading and backpressure notes are at the top of the .mm.
//
// All four methods are called on the main thread (JS is on the main thread) and return immediately;
// the results later come back to the main thread, where the engine resolves or rejects the Promise
// for that callId.
#import <Foundation/Foundation.h>

#include <memory>
#include <string>

#include "Engine.h"   // core/engine/

@interface NacreFetchService : NSObject

// engine is the same one NacreRuntime holds. workQueue is a concurrent queue that heavy work
// (decoding) is sent to; the runtime creates it, and reading Blob contents uses it too
- (instancetype)initWithEngine:(std::shared_ptr<std::unique_ptr<nacre::Engine>>)engine
                     workQueue:(dispatch_queue_t)workQueue;

// Sends a request. Returns the request's number, used later for reading the content, cancelling and
// releasing; returns 0 on bad arguments, and that Promise is rejected on the next turn. body is an
// NacreBlob or nil
- (int)fetchStart:(const std::string&)urlText
          options:(const std::string&)optionsJSON
             body:(id)body
           callId:(int)callId;
// Reads the content. kind is text / blob / arrayBuffer (delivered once the download finishes), or
// chunk (whatever there is)
- (void)fetchReadBody:(int)requestId kind:(const std::string&)kindText callId:(int)callId;
- (void)fetchCancel:(int)requestId;
// Nobody will read this request's content again; release its record, and stop it if it hasn't
// finished downloading
- (void)fetchRelease:(int)requestId;

// Called on runtime teardown: cancels requests still running and releases the session
- (void)invalidate;

@end
