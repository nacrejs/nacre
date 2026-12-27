// Native modules: bring in your own native code and let JS call it.
//
// This is a **public** header (in the umbrella header Nacre.h), pure ObjC, also usable from Swift
// (import Nacre). A module has a name, with three kinds of things under it:
//
//   sync methods    in JS module.call('name', ...args), the return value comes back right away
//   async methods   in JS module.callAsync('name', ...args), a Promise
//   events          in JS module.addEventListener('type', listener)
//
// The entry point on the JS side is application.nativeModules.get('module name').
//
// ---- Values ----
//
// Arguments, return values and event data are all of the kinds below, nestable in each other:
//
//   JS                      native
//   null / undefined        NSNull (a top-level return value may also just be nil)
//   true / false            NSNumber (booleans; told apart from numbers, see +isBoolean:)
//   number                  NSNumber
//   string                  NSString
//   array                   NSArray
//   object                  NSDictionary (NSString keys)
//   ArrayBuffer             NSData
//
// Anything else (NSDate, NSURL, your own classes…) can't get across: returning such a value gives
// JS a TypeError; it isn't quietly replaced with something else. Convert it to one of the kinds
// above yourself first.
//
// ---- Threads ----
//
// Method handlers are **always called on the main thread** (JS is on the main thread). While a sync
// method runs, JS and the UI are both waiting, so it must be fast; make slow work an async method,
// send it to the background yourself in the handler, and call resolve / reject when done. Those two
// callbacks and -emitEvent:detail: can be called on any thread.
//
// ---- Registration ----
//
// ObjC: register in the +load of any class in the framework. It runs once the framework is embedded
// in the app, and the host writes no code.
//
//     @implementation RiskModuleLoader
//     + (void)load {
//       NacreModule *module = [[NacreModule alloc] initWithName:@"risk"];
//       [module addMethod:@"deviceToken" handler:^id(NSArray *arguments) {
//         return RiskSDK.shared.deviceToken ?: [NSNull null];
//       }];
//       [NacreModule registerModule:module];
//     }
//     @end
//
// Swift has no +load and takes another route: write a class conforming to NacreModuleProvider and
// make it the framework's principal class (NSPrincipalClass in Info.plist; when Xcode generates the
// Info.plist, the build setting INFOPLIST_KEY_NSPrincipalClass). The runtime finds it the first
// time JS uses application.nativeModules and registers the modules it returns.
//
//     @objc(RiskModuleProvider)
//     final class RiskModuleProvider: NSObject, NacreModuleProvider {
//       static func nacreModules() -> [NacreModule] {
//         let module = NacreModule(name: "risk")
//         module.addMethod("deviceToken") { _ in RiskSDK.shared.deviceToken }
//         return [module]
//       }
//     }
//
// For the complete guide see docs/guides/native-modules.md.
#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// The error domain used by errors created with +errorWithName:message:.
FOUNDATION_EXPORT NSErrorDomain const NacreModuleErrorDomain;
/// Key in an error's userInfo: the name of the Error on the JS side. The value is an NSString.
FOUNDATION_EXPORT NSErrorUserInfoKey const NacreModuleErrorNameKey;

/// Handler of a sync method. Called on the main thread.
///
/// The return value goes to JS; returning nil or NSNull gives JS null. **To report an error, return
/// an NSError** (created with +errorWithName:message:, or an NSError from elsewhere returned as
/// is), and call() on the JS side throws it.
typedef id _Nullable (^NacreModuleMethod)(NSArray *arguments);

/// Callback an async method uses to deliver its result. Can be called on any thread.
typedef void (^NacreModuleResolve)(id _Nullable value);
/// Callback an async method uses to report an error. Can be called on any thread.
typedef void (^NacreModuleReject)(NSError *error);

/// Handler of an async method. Called on the main thread and must return quickly: send slow work to
/// the background yourself.
///
/// Call **only one of** resolve and reject, **and only once**. A second call is ignored and prints
/// a runtime warning. If neither is called before both are released, the Promise on the JS side is
/// rejected (it never hangs forever).
typedef void (^NacreModuleAsyncMethod)(NSArray *arguments, NacreModuleResolve resolve,
                                       NacreModuleReject reject);

/// A native module: a name, with methods and events under it.
///
/// Create it, add the methods and events, then register it. **Nothing can be added after
/// registration** (additions are ignored and print a runtime warning); firing events is what
/// happens after registration.
@interface NacreModule : NSObject

- (instancetype)init NS_UNAVAILABLE;
+ (instancetype)new NS_UNAVAILABLE;

/// name is what JS passes to application.nativeModules.get(name), and can't be an empty string.
/// It must be unique in the whole app, so avoid generic names: include your bundle ID or product
/// name.
- (instancetype)initWithName:(NSString *)name NS_DESIGNATED_INITIALIZER;

@property(nonatomic, readonly, copy) NSString *name;
/// Whether registration succeeded.
@property(nonatomic, readonly, getter=isRegistered) BOOL registered;

/// Adds a sync method. Method names must be unique within a module (sync and async counted
/// together).
- (void)addMethod:(NSString *)name
          handler:(NacreModuleMethod)handler NS_SWIFT_NAME(addMethod(_:handler:));

/// Adds an async method. On the JS side it is a Promise.
- (void)addAsyncMethod:(NSString *)name
               handler:(NacreModuleAsyncMethod)handler NS_SWIFT_NAME(addAsyncMethod(_:handler:));

/// Declares an event this module fires. Listening for an undeclared event name throws on the JS
/// side, and firing it natively is dropped as well: a misspelled name reports errors at both ends
/// instead of silently never arriving.
/// The name can't be an empty string and can't start with @.
- (void)addEvent:(NSString *)type NS_SWIFT_NAME(addEvent(_:));

/// Fires an event. Can be called on any thread. JS receives it one turn later, and the event
/// object's detail is the detail given here (nil means null).
///
/// Events fired one after another on the same thread reach JS in the same order. If nobody on the
/// JS side listens to the event, nothing happens; it isn't queued.
- (void)emitEvent:(NSString *)type
           detail:(nullable id)detail NS_SWIFT_NAME(emit(_:detail:));

/// Registers a module; from then on JS can get it. Can be called on any thread.
///
/// Returns NO if it wasn't registered: the name is already taken by another module (the first one
/// registered stays and isn't overwritten), or this module has already been registered. A runtime
/// warning is printed as well.
+ (BOOL)registerModule:(NacreModule *)module NS_SWIFT_NAME(register(_:));

/// Creates an error. On the JS side it is an Error with the name and message given here; when name
/// is "TypeError" or "RangeError" it is an instance of that class.
+ (NSError *)errorWithName:(NSString *)name
                   message:(NSString *)message NS_SWIFT_NAME(error(name:message:));
/// Same as above, plus a numeric code (error.code on the JS side).
+ (NSError *)errorWithName:(NSString *)name
                   message:(NSString *)message
                      code:(NSInteger)code NS_SWIFT_NAME(error(name:message:code:));

/// Whether this value from JS is a boolean (true / false).
///
/// Booleans and numbers both arrive natively as NSNumber, and -boolValue gives YES for both 1 and
/// true; in Swift `value as? Bool` also succeeds for 0 and 1. Use this to tell them apart.
+ (BOOL)isBoolean:(nullable id)value;

@end

/// Modules written in Swift register through this (ObjC can use it too; +load isn't required).
///
/// Write a class conforming to it and make it the framework's principal class (NSPrincipalClass).
/// The first time JS uses application.nativeModules, the runtime goes through the principal classes
/// of the frameworks embedded in the app, calls +nacreModules once on each that conforms to this
/// protocol, and registers the modules returned. Called on the main thread, once per class.
@protocol NacreModuleProvider <NSObject>
+ (NSArray<NacreModule *> *)nacreModules;
@end

NS_ASSUME_NONNULL_END
