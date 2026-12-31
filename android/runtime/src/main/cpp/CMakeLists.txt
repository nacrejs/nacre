# The runtime's native part: core/engine (the engine shared by both platforms) plus the Android-side JNI.
cmake_minimum_required(VERSION 3.22)
project(nacre CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# This file is in android/runtime/src/main/cpp/; five levels up is the repository root
get_filename_component(REPO_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/../../../../.." ABSOLUTE)
set(CORE_ENGINE "${REPO_ROOT}/core/engine")
set(CORE_URL "${REPO_ROOT}/core/url")
set(V8_DIR "${REPO_ROOT}/android/Vendor/v8")
set(ADA_DIR "${REPO_ROOT}/core/Vendor/ada")
set(V8_LIB "${V8_DIR}/lib/${ANDROID_ABI}/libv8_monolith.a")

if(NOT EXISTS "${V8_LIB}")
  message(FATAL_ERROR "${V8_LIB} not found; run android/scripts/fetch-v8.sh first")
endif()

if(NOT EXISTS "${ADA_DIR}/ada.cpp")
  message(FATAL_ERROR "${ADA_DIR}/ada.cpp not found; run scripts/fetch-ada.sh first")
endif()

add_library(v8_monolith STATIC IMPORTED)
set_target_properties(v8_monolith PROPERTIES IMPORTED_LOCATION "${V8_LIB}")

add_library(nacre SHARED
  NacreJni.cpp
  NacreDrawingHelpers.cpp
  NacreBiometricHelpers.cpp
  NacreWidgetsHelpers.cpp
  NacreSystemHelpers.cpp
  NacreListsLayoutHelpers.cpp
  NacreDeviceHelpers.cpp
  NacreWindowHelpers.cpp
  NacreAnimationHelpers.cpp
  NacreImageHelpers.cpp
  NacreListExtrasHelpers.cpp
  NacreTextHelpers.cpp
  NacreContentShareHelpers.cpp
  NacreAutofillHelpers.cpp
  NacreNotificationLocationHelpers.cpp
  NacreMediaHelpers.cpp
  NacreAccessibilityHelpers.cpp
  NacreWebViewHelpers.cpp
  NacreGestureHelpers.cpp
  generated/NacreViewGen.cpp
  generated/NacreDrawingGen.cpp
  generated/NacreWidgetsGen.cpp
  generated/NacreSystemGen.cpp
  "${CORE_ENGINE}/Engine.cpp"
  "${CORE_ENGINE}/TextCodec.cpp"
  "${CORE_ENGINE}/WebGlobals.cpp"
  "${CORE_URL}/UrlParts.cpp"
  "${ADA_DIR}/ada.cpp"
)

target_include_directories(nacre PRIVATE "." "${CORE_ENGINE}" "${CORE_URL}" "${ADA_DIR}" "${V8_DIR}/include")

# URLPattern isn't needed, so it isn't built in
target_compile_definitions(nacre PRIVATE ADA_INCLUDE_URL_PATTERN=0)

# These two macros determine the layout of V8 objects and must match the prebuilt library,
# which has pointer compression on (the library defines v8::internal::MainCage::base_).
# The iOS library has it off, so iOS doesn't define them. If they don't match, V8 reports
# "Embedder-vs-V8 build configuration mismatch" during initialization.
target_compile_definitions(nacre PRIVATE V8_COMPRESS_POINTERS V8_31BIT_SMIS_ON_64BIT_ARCH)

# V8 is built without RTTI, the same as on iOS
target_compile_options(nacre PRIVATE -fno-rtti)

target_link_libraries(nacre PRIVATE v8_monolith log dl)
