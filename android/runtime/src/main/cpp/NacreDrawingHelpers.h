// Handwritten C++ JNI constructors and ExtendClass helpers for the Android drawing domain.
#pragma once

#include "NacreAndroidBinding.h"

extern "C" {
void Drawing_Rect_Ctor(nacre::NativeCall& call, void*);
void Drawing_RectF_Ctor(nacre::NativeCall& call, void*);
void Drawing_Matrix_Ctor(nacre::NativeCall& call, void*);
void Drawing_LinearGradient_Ctor(nacre::NativeCall& call, void*);
void Drawing_RadialGradient_Ctor(nacre::NativeCall& call, void*);
void Drawing_SweepGradient_Ctor(nacre::NativeCall& call, void*);
void Drawing_BitmapShader_Ctor(nacre::NativeCall& call, void*);
void Drawing_ComposeShader_Ctor(nacre::NativeCall& call, void*);
void Drawing_PorterDuffColorFilter_Ctor(nacre::NativeCall& call, void*);
void Drawing_ColorMatrix_Ctor(nacre::NativeCall& call, void*);
void Drawing_ColorMatrixColorFilter_Ctor(nacre::NativeCall& call, void*);
void Drawing_BlurMaskFilter_Ctor(nacre::NativeCall& call, void*);
void Drawing_Paint_Ctor(nacre::NativeCall& call, void*);
void Drawing_Path_Ctor(nacre::NativeCall& call, void*);
void Drawing_Canvas_Ctor(nacre::NativeCall& call, void*);
void Drawing_ColorDrawable_Ctor(nacre::NativeCall& call, void*);
void Drawing_GradientDrawable_Ctor(nacre::NativeCall& call, void*);
void Drawing_BitmapDrawable_Ctor(nacre::NativeCall& call, void*);
void Drawing_RippleDrawable_Ctor(nacre::NativeCall& call, void*);
}

void RegisterDrawingHelpers(nacre::Engine* engine, int sdk_int);
