// Native C++ V8 bindings for MediaStore constants, PickImagesMaxLimit, and ContentResolver permissions.
#include "NacreMediaHelpers.h"

#include <string>

#include "NacreAndroidBinding.h"

namespace {

void MediaStore_constantsJson(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "mediaConstantsJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"{}");
}

void MediaStore_getContentUri(nacre::NativeCall& call, void*) {
  std::u16string collection;
  std::u16string volume;
  if (!call.AsUtf16(0, &collection)) return;
  if (!call.AsUtf16(1, &volume)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "mediaGetContentUri", "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;");
  jstring jcol = NacreToJString(env, collection);
  jstring jvol = NacreToJString(env, volume);
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid, jcol, jvol));
  env->DeleteLocalRef(jcol);
  env->DeleteLocalRef(jvol);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"");
}

void MediaStore_pickImagesMaxLimit(nacre::NativeCall& call, void*) {
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "mediaPickImagesMaxLimit", "()I");
  jint res = env->CallIntMethod(NacreBridge(), mid);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnInt(static_cast<int64_t>(res));
}

void Activity_mediaPtr(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "_mediaActivityPtr")) return;
  call.ReturnInt(static_cast<int64_t>(reinterpret_cast<intptr_t>(call.SelfPtr())));
}

void ContentResolver_persistedUriPermissionsJson_Get(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "persistedUriPermissions")) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(cls, "mediaPersistedUriPermissionsJson", "()Ljava/lang/String;");
  auto res = static_cast<jstring>(env->CallObjectMethod(NacreBridge(), mid));
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"[]");
}

void ContentResolver_persistablePermissionRaw(nacre::NativeCall& call, void*) {
  if (!NacreRequireSelf(call, "takePersistableUriPermission")) return;
  bool take = false;
  if (!call.AsBool(0, &take)) return;
  std::u16string uri;
  if (!call.AsUtf16(1, &uri)) return;
  bool read = false;
  bool write = false;
  if (!call.AsBool(2, &read)) return;
  if (!call.AsBool(3, &write)) return;
  JNIEnv* env = NacreCurrentEnv();
  static jclass cls = NacreFindGlobalClass(env, "nacre/runtime/NativeBridge");
  static jmethodID mid = env->GetMethodID(
      cls, "mediaTakeOrReleasePersistablePermissionJson", "(ZLjava/lang/String;ZZ)Ljava/lang/String;");
  jstring juri = NacreToJString(env, uri);
  auto res = static_cast<jstring>(env->CallObjectMethod(
      NacreBridge(), mid,
      static_cast<jboolean>(take ? JNI_TRUE : JNI_FALSE),
      juri,
      static_cast<jboolean>(read ? JNI_TRUE : JNI_FALSE),
      static_cast<jboolean>(write ? JNI_TRUE : JNI_FALSE)));
  env->DeleteLocalRef(juri);
  if (NacreCheckJavaException(env, call)) return;
  call.ReturnUtf16(res ? NacreFromCharSequence(env, res) : u"null");
}

}  // namespace

void RegisterMediaHelpers(nacre::Engine* engine, int) {
  nacre::NativeClassDef ms;
  ms.name = "MediaStore";
  ms.super_name = nullptr;
  ms.constructable = false;
  ms.unconstructable_hint = "Illegal constructor: MediaStore only has static members";
  ms.static_methods = {
      {"_constantsJson", MediaStore_constantsJson, nullptr},
      {"_getContentUri", MediaStore_getContentUri, nullptr},
      {"_pickImagesMaxLimit", MediaStore_pickImagesMaxLimit, nullptr},
  };
  engine->RegisterClass(std::move(ms));

  engine->ExtendClass("ContentResolver", {
      {"_persistedUriPermissionsJson", ContentResolver_persistedUriPermissionsJson_Get, nullptr, nullptr},
  }, {
      {"_persistablePermissionRaw", ContentResolver_persistablePermissionRaw, nullptr},
  });

  engine->ExtendClass("Activity", {}, {
      {"_mediaActivityPtr", Activity_mediaPtr, nullptr},
  });
}
