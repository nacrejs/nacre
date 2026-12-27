// Handwritten C++ JNI constructors and ExtendClass helpers for LayoutParams, ImageView,
// ScrollView/HorizontalScrollView, EditText, and Activity soft input.
#pragma once

#include "NacreAndroidBinding.h"

extern "C" {
void Widgets_LayoutParams_Ctor(nacre::NativeCall& call, void*);
void Widgets_MarginLayoutParams_Ctor(nacre::NativeCall& call, void*);
void Widgets_LinearLayoutParams_Ctor(nacre::NativeCall& call, void*);
void Widgets_FrameLayoutParams_Ctor(nacre::NativeCall& call, void*);
}

void RegisterWidgetsHelpers(nacre::Engine* engine, int sdk_int);
