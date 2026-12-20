// Pure C++ native class binding ABI for Nacre's V8 engine.
//
// Lets platform bridges register classes, properties, methods, and GC ownership edges directly
// into V8 without exposing V8 headers or types outside core/engine/.
#pragma once

#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

#include "NativeObjectRef.h"

namespace nacre {

// Opaque handle to a JS value valid only during the current native callback frame.
struct JsValue {
  const void* opaque = nullptr;
};

// Per-invocation view of arguments, `this`, GC ownership edges, and return/error sinks.
// Implemented inside Engine.cpp; platform code receives a reference on every callback.
class NativeCall {
 public:
  virtual ~NativeCall() = default;

  virtual int ArgCount() const = 0;
  virtual JsValue Arg(int index) const = 0;
  virtual bool IsNullOrUndefined(int index) const = 0;

  virtual bool AsBool(int index, bool* out) const = 0;
  virtual bool AsDouble(int index, const char* name, double* out) const = 0;
  virtual bool AsDoubleOrInfinity(int index, const char* name, double* out) const = 0;
  virtual bool AsInt64(int index, const char* name, int64_t* out) const = 0;
  virtual bool AsString(int index, std::string* out) const = 0;
  virtual bool AsStringOrNull(int index, bool* is_null, std::string* out) const = 0;
  virtual bool AsUtf16(int index, std::u16string* out) const = 0;
  virtual bool AsUtf16OrNull(int index, bool* is_null, std::u16string* out) const = 0;
  virtual bool AsStringArray(int index, const char* name,
                             std::vector<std::string>* out) const = 0;
  virtual bool AsDoubleArray(int index, const char* name, bool allow_null, bool* is_null,
                             std::vector<double>* out) const = 0;
  virtual bool AsJsArray(int index, const char* what, bool allow_null, bool* is_null,
                         std::vector<JsValue>* out) const = 0;
  virtual bool AsNativeArray(int index, const char* expected_class, const char* what,
                             std::vector<void*>* out_ptrs) const = 0;
  virtual bool AsJson(int index, std::string* out) const = 0;
  virtual bool AsPacked(int index, std::string* out) const = 0;
  virtual bool AsDateMs(int index, const char* what, bool allow_null, bool* is_null,
                        double* out_ms) const = 0;
  virtual bool AsNative(int index, const char* expected_class, bool allow_null,
                        void** out_ptr) const = 0;
  virtual bool AsNative(int index, const char* expected_class, bool allow_null,
                        const char* what, void** out_ptr) const {
    return AsNative(index, expected_class, allow_null, out_ptr);
  }
  virtual bool AsNativeSetter(int index, const char* expected_class, bool allow_null,
                              const char* what, void** out_ptr) const {
    return AsNative(index, expected_class, allow_null, what, out_ptr);
  }

  virtual bool HasField(int index, const char* key) const = 0;
  virtual JsValue Field(JsValue obj, const char* key) const = 0;
  virtual bool ReadDoubleField(JsValue obj, const char* key, const char* what,
                               double* out) const = 0;
  virtual bool ReadBoolField(JsValue obj, const char* key, bool fallback,
                             bool* out) const = 0;
  virtual bool ReadStringField(JsValue obj, const char* key, std::string* out) const = 0;
  virtual bool ReadStringArrayField(JsValue obj, const char* key, const char* what,
                                    std::vector<std::string>* out) const = 0;

  virtual bool IsNumberValue(JsValue v) const = 0;
  virtual bool IsStringValue(JsValue v) const = 0;
  virtual bool IsBoolValue(JsValue v) const = 0;
  virtual bool IsObjectValue(JsValue v) const = 0;
  virtual bool AsDoubleValue(JsValue v, const char* name, double* out) const = 0;
  virtual bool AsUtf16Value(JsValue v, std::u16string* out) const = 0;
  virtual bool AsNativeValue(JsValue v, const char* expected_class, bool allow_null,
                             const char* what, void** out_ptr) const = 0;
  virtual void* RawNativePtr(JsValue v) const = 0;
  virtual std::string DescribeValue(JsValue v) const = 0;

  virtual bool AsCallback(int index, bool once, int* out_callback_id) const = 0;

  virtual bool IsInstance() const = 0;
  virtual void* SelfPtr() const = 0;
  virtual JsValue Self() const = 0;
  virtual void BindSelf(const NativeObjectRef& ref) = 0;

  virtual void Own(const char* slot, JsValue child) = 0;
  virtual void OwnOn(JsValue owner, const char* slot, JsValue child) = 0;
  virtual void OwnOne(const char* group, JsValue child) = 0;
  virtual void OwnOneOn(JsValue owner, const char* group, JsValue child) = 0;
  virtual void Disown(const char* group, JsValue child) = 0;
  virtual void DisownOn(JsValue owner, const char* group, JsValue child) = 0;
  virtual void OwnAll(const char* slot, const std::vector<JsValue>& children) = 0;
  virtual JsValue OwnedValue(const char* slot) const = 0;

  virtual void ReturnUndefined() = 0;
  virtual void ReturnNull() = 0;
  virtual void ReturnBool(bool value) = 0;
  virtual void ReturnNumber(double value) = 0;
  virtual void ReturnInt(int64_t value) = 0;
  virtual void ReturnString(const std::string& value) = 0;
  virtual void ReturnUtf16(const std::u16string& value) = 0;
  virtual void ReturnStringArray(const std::vector<std::string>& values) = 0;
  virtual void ReturnDoubleArray(const std::vector<double>& values) = 0;
  virtual void ReturnJson(const std::string& json) = 0;
  virtual void ReturnDateMs(double ms) = 0;
  virtual void ReturnNative(const NativeObjectRef& ref) = 0;
  virtual JsValue WrapObject(const NativeObjectRef& ref) = 0;
  virtual void ReturnValue(JsValue val) = 0;
  virtual void ReturnOwnedNative(const char* slot, const NativeObjectRef& ref) = 0;
  virtual void ReturnNativeArray(const std::vector<NativeObjectRef>& refs) = 0;
  virtual void ReturnStruct(const char* struct_name, const double* fields, size_t count) = 0;

  virtual void ThrowTypeError(const std::string& message) = 0;
  virtual void ThrowError(const std::string& name, const std::string& message) = 0;
  virtual void Warn(const std::string& message) = 0;
};

using NativeConstructorFn = void (*)(NativeCall& call, void* user_data);
using NativeGetterFn = void (*)(NativeCall& call, void* user_data);
using NativeSetterFn = void (*)(NativeCall& call, void* user_data);
using NativeMethodFn = void (*)(NativeCall& call, void* user_data);

struct NativePropertyDef {
  const char* name = nullptr;
  NativeGetterFn getter = nullptr;
  NativeSetterFn setter = nullptr;
  void* user_data = nullptr;
};

struct NativeMethodDef {
  const char* name = nullptr;
  NativeMethodFn fn = nullptr;
  void* user_data = nullptr;
};

struct NativeClassDef {
  const char* name = nullptr;
  const char* super_name = nullptr;  // e.g. "EventTarget", "NSObject", "UIView", or nullptr
  bool constructable = true;
  const char* unconstructable_hint = nullptr;

  NativeConstructorFn ctor = nullptr;
  void* ctor_data = nullptr;

  std::vector<NativePropertyDef> properties;
  std::vector<NativeMethodDef> methods;
  std::vector<NativePropertyDef> static_properties;
  std::vector<NativeMethodDef> static_methods;
};

}  // namespace nacre
