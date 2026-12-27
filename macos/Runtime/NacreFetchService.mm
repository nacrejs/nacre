#import "NacreFetchService.h"

#include "Bridge/NacreBridge.h"

using namespace nacre_bridge;

// ---------------------------------------------------------------------------
// fetch
// ---------------------------------------------------------------------------
//
// Division of threads (settled by measurement):
//
//   NSURLSession thread pool    DNS/TCP/TLS/transfer/gzip, the system's, parallel
//          ↓
//   serial delegate queue       **only the lightest work**: append data, record state, one dispatch
//          ↓
//   concurrent queue            CPU work such as UTF-8 decoding
//          ↓
//   main thread                 create V8 objects, resolve Promises
//
// The middle layer was forced by measurement: 20 concurrent requests, each callback doing 100ms of
// heavy work, take 2179ms done directly on the delegate queue (fully serial), and only 166ms sent
// to the concurrent queue.
//
// Reading while downloading (response.body) takes the same path without waiting for the end: every
// read() call from JS asks once (kind "chunk"), and all bytes accumulated at that moment are handed
// over as one chunk; if there are none, it waits until there are. So the number of trips to the
// main thread never exceeds the number of read() calls, and while the main thread is busy the data
// accumulates here and the next chunk is just bigger.
//
// Backpressure: once JS starts reading in chunks, the task is suspended when the accumulated bytes
// reach kStreamHighWaterMark and resumed once they are read. When and whether to read is up to JS;
// this only takes care of "stop receiving when too much has piled up". Requests never read in
// chunks aren't affected and keep receiving until done.

// How many bytes a chunk-read request accumulates before pausing. 1 MiB:
//   - the system delivers 16 KB to 128 KB per callback (measured with a native probe on macOS),
//     so filling it takes 8 to 64 callbacks, and when reading keeps up it doesn't keep pausing
//     and resuming
//   - at 100 Mbps it fills in about 80 ms, far slower than one JS read cycle
//   - each slowly read stream occupies at most this much memory
static const NSUInteger kStreamHighWaterMark = 1 << 20;

@interface NacreFetchTask : NSObject
@property(nonatomic) int requestId;
@property(nonatomic, strong) NSURLSessionDataTask* task;
@property(nonatomic, strong) NSMutableData* body;
@property(nonatomic) BOOL completed;      // the body finished downloading (success or failure)
// The response headers have been handed to JS. From this moment JS has a Response, which is
// responsible for cleaning up this record (it comes to fetchRelease when collected); requests that
// end before this have nobody to clean them up
@property(nonatomic) BOOL responded;
@property(nonatomic, strong) NSError* error;
// The call waiting for the body. Headers arrive first and the body later, so read may come before
// completion.
// When kind is "chunk" it waits for the next chunk and is answered as soon as data arrives; the
// others wait for the whole download
@property(nonatomic) int pendingBodyCallId;
@property(nonatomic, copy) NSString* pendingBodyKind;
// JS has read this request in chunks (response.body's read()). Backpressure applies only from this
// moment
@property(nonatomic) BOOL streaming;
// We suspended the task because too much had accumulated
@property(nonatomic) BOOL suspended;
@end

@implementation NacreFetchTask
@end

@interface NacreFetchService () <NSURLSessionDataDelegate>
@end

@implementation NacreFetchService {
  // The same one NacreRuntime holds: once the engine is destroyed *engine is empty, so always check
  // it before resolving on the main thread
  std::shared_ptr<std::unique_ptr<nacre::Engine>> _engine;
  // _fetchTasks is only accessed on _fetchQueue, so no lock is needed
  NSURLSession* _session;
  NSOperationQueue* _delegateQueue;     // serial, only the lightest work
  dispatch_queue_t _fetchQueue;         // serial, guards _fetchTasks
  dispatch_queue_t _workQueue;          // concurrent, for heavy work such as decoding. Provided by the runtime; reading Blobs uses it too
  NSMutableDictionary<NSNumber*, NacreFetchTask*>* _fetchTasks;
  int _nextRequestId;
}

- (instancetype)initWithEngine:(std::shared_ptr<std::unique_ptr<nacre::Engine>>)engine
                     workQueue:(dispatch_queue_t)workQueue {
  if ((self = [super init])) {
    _engine = engine;
    _workQueue = workQueue;
    _fetchTasks = [NSMutableDictionary dictionary];
    _nextRequestId = 1;
    _fetchQueue = dispatch_queue_create("nacre.fetch", DISPATCH_QUEUE_SERIAL);
    // The delegate queue is serial (maxConcurrent = 1): callback order must be deterministic, and
    // we only do the lightest work on it; heavy work goes to _workQueue
    _delegateQueue = [NSOperationQueue new];
    _delegateQueue.maxConcurrentOperationCount = 1;
    _delegateQueue.name = @"nacre.fetch.delegate";
  }
  return self;
}

// The session strongly references its delegate (this object), and without invalidate neither side
// can be released.
// Called on runtime teardown
- (void)invalidate {
  [_session invalidateAndCancel];
  _session = nil;
}

- (NSURLSession*)fetchSession {
  if (!_session) {
    NSURLSessionConfiguration* cfg =
        [NSURLSessionConfiguration defaultSessionConfiguration];
    _session = [NSURLSession sessionWithConfiguration:cfg
                                             delegate:self
                                        delegateQueue:_delegateQueue];
  }
  return _session;
}

- (int)fetchStart:(const std::string&)urlText
          options:(const std::string&)optionsJSON
             body:(id)body
           callId:(int)callId {
  auto engine = _engine;
  NSURL* url = [NSURL URLWithString:@(urlText.c_str())];
  if (url == nil || url.scheme.length == 0) {
    // Reject immediately, but on the next turn: JS doesn't even have the Promise yet
    dispatch_async(dispatch_get_main_queue(), ^{
      if (*engine) (*engine)->RejectCall(callId, "TypeError", "the URL is not valid");
    });
    return 0;
  }

  id decoded = DecodeJSON(optionsJSON);
  NSDictionary* opts = [decoded isKindOfClass:NSDictionary.class] ? decoded : @{};
  NSMutableURLRequest* req = [NSMutableURLRequest requestWithURL:url];
  NSString* method = opts[@"method"];
  req.HTTPMethod = [method isKindOfClass:NSString.class] ? method.uppercaseString : @"GET";
  NSArray* headerPairs = opts[@"headers"];
  if ([headerPairs isKindOfClass:NSArray.class]) {
    for (NSArray* pair in headerPairs) {
      if (![pair isKindOfClass:NSArray.class] || pair.count != 2) continue;
      // add rather than set: multiple values with the same name must be kept
      [req addValue:pair[1] forHTTPHeaderField:pair[0]];
    }
  }
  // The request body only accepts Blob: strings, ArrayBuffers and typed arrays have all been
  // wrapped in a Blob on the JS side.
  // NSData is immutable and goes to the request directly, without copying
  if (body != nil) {
    if (![body isKindOfClass:NacreBlob.class]) {
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) (*engine)->RejectCall(callId, "TypeError", "fetch body must be a Blob");
      });
      return 0;
    }
    req.HTTPBody = ((NacreBlob*)body).data;
  }

  const int requestId = _nextRequestId++;
  NacreFetchTask* entry = [NacreFetchTask new];
  entry.requestId = requestId;
  entry.body = [NSMutableData data];
  entry.pendingBodyCallId = 0;
  entry.task = [[self fetchSession] dataTaskWithRequest:req];
  // taskDescription is the thread that leads from a delegate callback back to the requestId
  entry.task.taskDescription = [NSString stringWithFormat:@"%d:%d", requestId, callId];
  dispatch_async(_fetchQueue, ^{
    self->_fetchTasks[@(requestId)] = entry;
  });
  [entry.task resume];
  return requestId;
}

// Maps the task in a delegate callback back to our record
- (void)withTask:(NSURLSessionTask*)task
              do:(void (^)(NacreFetchTask* entry, int callId))block {
  NSArray* parts = [task.taskDescription componentsSeparatedByString:@":"];
  if (parts.count != 2) return;
  const int requestId = [parts[0] intValue];
  const int callId = [parts[1] intValue];
  dispatch_async(_fetchQueue, ^{
    NacreFetchTask* entry = self->_fetchTasks[@(requestId)];
    if (entry) block(entry, callId);
  });
}

// Headers arrived: resolve the Response now, while the body is still downloading.
//
// "Arrived" is up to the system: measured, it only calls this method once the first byte of the
// response content arrives, not when the headers do (measured on the iOS 27.2 simulator and on
// macOS 27). So when the server sends headers and then delays the content, fetch's Promise is
// delayed too. Nothing here holds it back, and there is no way around it.
- (void)URLSession:(NSURLSession*)session
              dataTask:(NSURLSessionDataTask*)dataTask
    didReceiveResponse:(NSURLResponse*)response
     completionHandler:(void (^)(NSURLSessionResponseDisposition))completionHandler {
  completionHandler(NSURLSessionResponseAllow);
  auto engine = _engine;
  NSHTTPURLResponse* http =
      [response isKindOfClass:NSHTTPURLResponse.class] ? (NSHTTPURLResponse*)response : nil;
  [self withTask:dataTask
              do:^(NacreFetchTask* entry, int callId) {
                entry.responded = YES;
                NSMutableArray* headerPairs = [NSMutableArray array];
                [http.allHeaderFields
                    enumerateKeysAndObjectsUsingBlock:^(id k, id v, BOOL* stop) {
                      [headerPairs addObject:@[ [k description], [v description] ]];
                    }];
                NSDictionary* payload = @{
                  @"requestId" : @(entry.requestId),
                  @"status" : @(http ? http.statusCode : 200),
                  @"url" : response.URL.absoluteString ?: @"",
                  @"headers" : headerPairs,
                };
                const std::string json = EncodeJSON(payload);
                dispatch_async(dispatch_get_main_queue(), ^{
                  if (*engine) (*engine)->SettleJSON(callId, json);
                });
              }];
}

// A data chunk arrived: only append on the delegate queue, never do work here
- (void)URLSession:(NSURLSession*)session
          dataTask:(NSURLSessionDataTask*)dataTask
    didReceiveData:(NSData*)data {
  [self withTask:dataTask
              do:^(NacreFetchTask* entry, int callId) {
                [entry.body appendData:data];
                if (!entry.streaming) return;
                if (entry.pendingBodyCallId != 0) {
                  // JS is waiting for the next chunk: give it now
                  const int waiting = entry.pendingBodyCallId;
                  entry.pendingBodyCallId = 0;
                  [self deliverChunk:entry callId:waiting];
                } else if (!entry.suspended && entry.body.length >= kStreamHighWaterMark) {
                  // Enough has accumulated and nobody has come to read: stop receiving for now.
                  // Measured on macOS, callbacks stop immediately after suspend; if the system
                  // still delivers a piece, append it as usual
                  entry.suspended = YES;
                  [entry.task suspend];
                }
              }];
}

- (void)URLSession:(NSURLSession*)session
                    task:(NSURLSessionTask*)task
    didCompleteWithError:(NSError*)error {
  [self withTask:task
              do:^(NacreFetchTask* entry, int callId) {
                entry.completed = YES;
                entry.error = error;
                if (!entry.responded) {
                  // It ended before the headers even arrived (couldn't connect, timed out,
                  // cancelled): reject fetch's Promise. JS never built a Response, so nobody will
                  // come to fetchRelease, and the record is deleted right here.
                  if (error) [self rejectCall:callId withError:error];
                  [self->_fetchTasks removeObjectForKey:@(entry.requestId)];
                  return;
                }
                // It failed after the headers arrived: fetch's Promise has long resolved, so the
                // error stays in the record and is handed over when the body is read
                if (entry.pendingBodyCallId != 0) {
                  // Someone is already waiting for the body, and it can be given now
                  const int waiting = entry.pendingBodyCallId;
                  entry.pendingBodyCallId = 0;
                  if ([entry.pendingBodyKind isEqualToString:@"chunk"]) {
                    [self deliverChunk:entry callId:waiting];
                  } else {
                    [self deliverBody:entry kind:entry.pendingBodyKind callId:waiting];
                  }
                }
              }];
}

- (void)rejectCall:(int)callId withError:(NSError*)error {
  auto engine = _engine;
  const BOOL cancelled = error.code == NSURLErrorCancelled;
  const std::string name = cancelled ? "AbortError" : "TypeError";
  NSString* text = cancelled
                       ? @"The operation was aborted"
                       : [NSString stringWithFormat:@"Network request failed: %@",
                                                    error.localizedDescription];
  const std::string message = text.UTF8String;
  dispatch_async(dispatch_get_main_queue(), ^{
    if (*engine) (*engine)->RejectCall(callId, name, message);
  });
}

// Actually hands the body over. The heavy work (UTF-8 decoding) is done on the concurrent queue.
- (void)deliverBody:(NacreFetchTask*)entry kind:(NSString*)kind callId:(int)callId {
  auto engine = _engine;
  if (entry.error) {
    [self rejectCall:callId withError:entry.error];
    return;
  }
  // This is only reached once the download is complete, and nobody appends to this buffer
  // afterwards: take it over directly without making a copy, the same as the chunk-read path
  NSData* data = entry.body;
  entry.body = [NSMutableData data];
  dispatch_async(_workQueue, ^{
    if ([kind isEqualToString:@"text"]) {
      // UTF-8 decoding: real CPU work, which is why the concurrent queue is needed. Per the Web:
      // invalid bytes become U+FFFD and a leading BOM is removed (the system decoder would turn the
      // whole text into an empty string if a single byte were invalid)
      NSString* text = NacreDecodeUtf8(data);
      const std::string json = EncodeJSON(text);
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) (*engine)->SettleJSON(callId, json);
      });
    } else if ([kind isEqualToString:@"blob"]) {
      // blob: the bytes never enter the V8 heap at all; the JS side only gets a handle
      NacreBlob* blob = [NacreBlob new];
      blob.data = data;
      blob.type = @"";
      dispatch_async(dispatch_get_main_queue(), ^{
        if (!*engine) return;
        (*engine)->SettleObject(
            callId, {(void*)CFAutorelease(CFBridgingRetain(blob)), "Blob"});
      });
    } else {
      // arrayBuffer: the NSData's memory goes straight to V8, zero-copy.
      // CFBridgingRetain transfers ownership, and the deleter releases it.
      const void* bytes = data.bytes;
      const size_t length = data.length;
      void* owned = (void*)CFBridgingRetain(data);
      dispatch_async(dispatch_get_main_queue(), ^{
        if (!*engine) {
          CFRelease(owned);
          return;
        }
        (*engine)->SettleBytes(
            callId, (void*)bytes, length,
            [](void* d, size_t len, void* info) { CFRelease(info); }, owned);
      });
    }
  });
}

// Chunk read: hands over all bytes accumulated so far as one chunk. Only called on _fetchQueue.
// The caller guarantees there is "something to give": bytes, or a request that has ended (success
// or failure).
//
// Errors take precedence over remaining bytes: after a request fails, the part not yet read is no
// longer given (consistent with the Web discarding queued chunks when a stream errors).
- (void)deliverChunk:(NacreFetchTask*)entry callId:(int)callId {
  auto engine = _engine;
  if (entry.error) {
    [self rejectCall:callId withError:entry.error];
    return;
  }
  if (entry.body.length == 0) {
    // Downloaded and fully read: null means there is no more
    dispatch_async(dispatch_get_main_queue(), ^{
      if (*engine) (*engine)->SettleJSON(callId, "null");
    });
    return;
  }
  // Hand over the whole buffer and start accumulating in a new one. Nobody changes the handed-over
  // block afterwards, so V8 takes over its memory directly without copying, the same path as
  // arrayBuffer().
  // From the system callback to here the data is copied only once (when appended to the buffer),
  // and not on the main thread
  NSMutableData* chunk = entry.body;
  entry.body = [NSMutableData data];
  if (entry.suspended) {
    // Read; keep receiving
    entry.suspended = NO;
    [entry.task resume];
  }
  const void* bytes = chunk.bytes;
  const size_t length = chunk.length;
  void* owned = (void*)CFBridgingRetain(chunk);
  dispatch_async(dispatch_get_main_queue(), ^{
    if (!*engine) {
      CFRelease(owned);
      return;
    }
    (*engine)->SettleBytes(
        callId, (void*)bytes, length,
        [](void* d, size_t len, void* info) { CFRelease(info); }, owned);
  });
}

// Stops a request's task. Only called on _fetchQueue.
// A task we have suspended is resumed first, then cancelled. Measured on macOS, cancelling while
// paused still delivers the completion callback and closes the connection; not measured on iOS, so
// it takes the path the system walks most often, "cancel a running task"
- (void)stopTask:(NacreFetchTask*)entry {
  if (entry.suspended) {
    entry.suspended = NO;
    [entry.task resume];
  }
  [entry.task cancel];
}

- (void)fetchReadBody:(int)requestId kind:(const std::string&)kindText callId:(int)callId {
  NSString* kind = @(kindText.c_str());
  auto engine = _engine;
  dispatch_async(_fetchQueue, ^{
    NacreFetchTask* entry = self->_fetchTasks[@(requestId)];
    if (!entry) {
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) (*engine)->RejectCall(callId, "TypeError", "this request is gone");
      });
      return;
    }
    if ([kind isEqualToString:@"chunk"]) {
      // Chunk read. On the first call, everything accumulated before (possibly already the whole
      // body) is given at once
      entry.streaming = YES;
      if (entry.body.length > 0 || entry.completed) {
        [self deliverChunk:entry callId:callId];
      } else {
        entry.pendingBodyCallId = callId;
        entry.pendingBodyKind = kind;
      }
      return;
    }
    if (entry.completed) {
      [self deliverBody:entry kind:kind callId:callId];
    } else {
      // The body is still downloading; record it and deliver on completion
      entry.pendingBodyCallId = callId;
      entry.pendingBodyKind = kind;
    }
  });
}

- (void)fetchCancel:(int)requestId {
  dispatch_async(_fetchQueue, ^{
    NacreFetchTask* entry = self->_fetchTasks[@(requestId)];
    if (entry) [self stopTask:entry];
  });
}


// Nobody will read this request's content again: the Response was collected, or its stream was
// cancel()ed.
//
// In the first case nobody is waiting for the body when this is reached (JS holds the Response
// while reading; see the built-in script's reading). In the second there may be: the stream was
// cancelled while read() was waiting for the next chunk. That call is settled here: once the record
// is deleted the completion callback can't find it, and unsettled, the JS side would hold the
// Response waiting for it forever
- (void)fetchRelease:(int)requestId {
  auto engine = _engine;
  dispatch_async(_fetchQueue, ^{
    NacreFetchTask* entry = self->_fetchTasks[@(requestId)];
    if (!entry) return;
    // Nobody wants it before the download finishes: stop downloading, otherwise it would finish in
    // the background only to be thrown away
    if (!entry.completed) [self stopTask:entry];
    if (entry.pendingBodyCallId != 0) {
      const int waiting = entry.pendingBodyCallId;
      entry.pendingBodyCallId = 0;
      dispatch_async(dispatch_get_main_queue(), ^{
        if (*engine) (*engine)->RejectCall(waiting, "AbortError", "The operation was aborted");
      });
    }
    [self->_fetchTasks removeObjectForKey:@(requestId)];
  });
}
@end
