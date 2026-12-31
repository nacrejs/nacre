// Common C++ JNI helper ABI used by bindgen-generated *Gen.cpp files.
#pragma once

#include <jni.h>
#include <string>

#include "Engine.h"

JNIEnv* NacreCurrentEnv();
jclass NacreFindGlobalClass(JNIEnv* env, const char* internal_name);
jobject NacreBridge();
jobject NacreObject(JNIEnv* env, void* ptr);
std::string NacreClassName(JNIEnv* env, void* ptr);
jobject NacreRequireSelf(nacre::NativeCall& call, const char* what);
bool NacreCheckJavaException(JNIEnv* env, nacre::NativeCall& call);
void* NacreIntern(JNIEnv* env, jobject local_obj);
void* NacreInternOwned(JNIEnv* env, jobject local_obj, void* owner_ptr);
void NacreReleaseCallback(int callback_id);
jstring NacreToJString(JNIEnv* env, const std::u16string& text);
std::u16string NacreFromCharSequence(JNIEnv* env, jobject cs);

void RegisterViewGen(nacre::Engine* engine, int sdk_int);
void RegisterDrawingGen(nacre::Engine* engine, int sdk_int);
void RegisterWidgetsGen(nacre::Engine* engine, int sdk_int);
void RegisterSystemGen(nacre::Engine* engine, int sdk_int);
void RegisterBiometricHelpers(nacre::Engine* engine, int sdk_int);
void RegisterListsLayoutHelpers(nacre::Engine* engine, int sdk_int);
void RegisterDeviceHelpers(nacre::Engine* engine, int sdk_int);
void RegisterWindowHelpers(nacre::Engine* engine, int sdk_int);
void RegisterAnimationHelpers(nacre::Engine* engine, int sdk_int);
void RegisterImageHelpers(nacre::Engine* engine, int sdk_int);
void RegisterListExtrasHelpers(nacre::Engine* engine, int sdk_int);
void RegisterTextHelpers(nacre::Engine* engine, int sdk_int);
void RegisterContentShareHelpers(nacre::Engine* engine, int sdk_int);
void RegisterAutofillHelpers(nacre::Engine* engine, int sdk_int);
void RegisterNotificationLocationHelpers(nacre::Engine* engine, int sdk_int);
void RegisterMediaHelpers(nacre::Engine* engine, int sdk_int);
void RegisterAccessibilityHelpers(nacre::Engine* engine, int sdk_int);
void RegisterWebViewHelpers(nacre::Engine* engine, int sdk_int);
void RegisterGestureHelpers(nacre::Engine* engine, int sdk_int);
