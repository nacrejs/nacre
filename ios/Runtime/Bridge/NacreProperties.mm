// The order table for property dispatch. Each capability domain's implementation is in a
// NacreProps*.mm; this file only decides "in what order to ask".
//
// The order is actually free: every cross-domain subclass/superclass pair was checked (UIButton,
// UIControl, UIScrollView, UIStackView, UIWindow against UIView), and **no key is handled by both
// sides**, so it makes no difference who is asked first. Domains with subclasses are still placed
// before View so that the rule "subclasses before superclasses" is visible at a glance in the order
// table; the same goes for order within a domain, for example UIButton's branch comes before
// UIControl's in the Control domain.
//
// Every channel **asks registered domains first** (NacreRegisterDomain, see NacreExtension.h), then
// runs the hard-coded chain below. Newly bound classes all go through registration, so this file
// needs no new lines; the ones below predate the registration mechanism and are migrated whenever
// their domain is touched.

#import "NacreBridge.h"

namespace nacre_bridge {

std::string ReadNativeProperty(id object, const std::string& name) {
  @autoreleasepool {
    NSString* key = @(name.c_str());
    id value = NacreDomainRead(object, key);
    if (value == nil) value = ReadSceneProperty(object, key);
    if (value == nil) value = ReadControlProperty(object, key);
    if (value == nil) value = ReadLayoutProperty(object, key);
    if (value == nil) value = ReadLayerProperty(object, key);
    if (value == nil) value = ReadWebSocketProperty(object, key);
    if (value == nil) value = ReadTraitProperty(object, key);
    if (value == nil) value = ReadViewProperty(object, key);
    if (value == nil) value = ReadResourceProperty(object, key);
    return EncodeJSON(value);
  }
}

// When a write fails, put a message in error and the engine throws a TypeError: a write that fails
// without an error is the hardest kind of bug to find. In both cases the message is composed in the
// domain: the object has no such writable property, or an enum was given an unknown name.
//
// The message can only be composed in the domain: the list of valid values lives in those tables,
// and the domain knows the context (which class, which property), so there is no clash like
// UIControl.state vs UIGestureRecognizer.state that indexing by property name alone would hit.
// Each domain's handler. Returns once one claims it (written, or error filled in)
static void DispatchWrite(id object, NSString* key, id value, std::string* error) {
  if (NacreDomainWrite(object, key, value, error)) return;
  if (WriteSceneProperty(object, key, value, error)) return;
  if (WriteControlProperty(object, key, value, error)) return;
  if (WriteLayoutProperty(object, key, value, error)) return;
  if (WriteLayerProperty(object, key, value, error)) return;
  if (WriteWebSocketProperty(object, key, value, error)) return;
  if (WriteResourceProperty(object, key, value, error)) return;
  if (WriteTraitProperty(object, key, value, error)) return;
  if (WriteViewProperty(object, key, value, error)) return;
  // Note: the normal JS path never reaches here. JS-side properties are accessors defined one by
  // one, so assignments to unknown names never cross the bridge; they attach an ordinary property
  // to the wrapper object instead (JS wrapper objects are still extensible). This message is a
  // fallback for calling __nacre_native.setProp directly.
  *error = [NSString stringWithFormat:@"%@ has no writable property %@",
                                      NSStringFromClass([object class]), key]
               .UTF8String;
}

void WriteNativeProperty(id object, const std::string& name, const std::string& json,
                         std::string* error, std::string* warning) {
  @autoreleasepool {
    NSString* key = @(name.c_str());
    id value = DecodeJSON(json);
    NacreClearUnknownEnumValue();
    DispatchWrite(object, key, value, error);
    // An enum property written with an unknown value: no throw, the value stays unchanged, and the
    // message goes out through warning instead, which JS prints as a warning. This applies only to
    // properties: enums in method arguments, options and constructor arguments do not come through
    // here and still throw.
    // The handlers all look the name up first and fill in error and return if it is not found, so the
    // value has not been touched by the time we get here
    if (!error->empty() && NacreSawUnknownEnumValue() && warning != nullptr) {
      *warning = *error;
      error->clear();
    }
  }
}

nacre::NativeObjectRef ReadNativeObjectProperty(id object, const std::string& name) {
  {
    nacre::NativeObjectRef ref = NacreDomainReadObject(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  {
    nacre::NativeObjectRef ref = ReadSceneObjectProperty(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  {
    nacre::NativeObjectRef ref = ReadControlObjectProperty(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  {
    nacre::NativeObjectRef ref = ReadLayoutObjectProperty(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  {
    nacre::NativeObjectRef ref = ReadLayerObjectProperty(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  {
    nacre::NativeObjectRef ref = ReadTraitObjectProperty(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  {
    nacre::NativeObjectRef ref = ReadViewObjectProperty(object, name);
    if (!ref.class_name.empty()) return ref;
  }
  return {};
}

// Property values that are arrays of native objects. This channel differs from the others: each
// domain only appends to refs, so there is no "who claims first".
std::vector<nacre::NativeObjectRef> ReadNativeObjectArrayProperty(
    id object, const std::string& name) {
  std::vector<nacre::NativeObjectRef> refs;
  NacreDomainReadObjectArray(object, name, refs);
  ReadSceneObjectArray(object, name, refs);
  ReadLayerObjectArray(object, name, refs);
  ReadViewObjectArray(object, name, refs);
  ReadResourceObjectArray(object, name, refs);
  return refs;
}

// Writing object values. Following Web IDL: objects are not converted, and a given object must be
// of the required class, otherwise it throws (each domain takes the value with
// NACRE_OBJECT_OR_NIL). null is allowed; these properties are all nullable.
void WriteNativeObjectProperty(id object, const std::string& name, void* valuePtr,
                               std::string* error) {
  id value = (__bridge id)valuePtr;
  if (NacreDomainWriteObject(object, name, value, error)) return;
  WriteSceneObjectProperty(object, name, value, error);
  WriteControlObjectProperty(object, name, value, error);
  WriteLayerObjectProperty(object, name, value, error);
  WriteViewObjectProperty(object, name, value, error);
}

// Writable object-array properties. Only the navigation stack for now, but the channel mirrors the
// read one and has the error outlet it needs: a wrong type is rejected outright rather than
// swallowed as nil.
void WriteNativeObjectArrayProperty(id object, const std::string& name,
                                    const std::vector<void*>& values,
                                    std::string* error) {
  if (NacreDomainWriteObjectArray(object, name, values, error)) return;
  if (WriteSceneObjectArray(object, name, values, error)) return;
  if (WriteLayerObjectArray(object, name, values, error)) return;
  *error = [NSString stringWithFormat:@"%@ has no writable object array property %s",
                                      NSStringFromClass([object class]), name.c_str()]
               .UTF8String;
}

}  // namespace nacre_bridge
