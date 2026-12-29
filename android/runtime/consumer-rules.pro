# What an app that shrinks the runtime with R8 must keep. Packaged into the AAR as its consumer
# rules, so they apply whatever the app's own R8 settings are (the generated project shrinks
# Release).

# C++ (NacreJni.cpp) looks these up by name and signature through JNI. Kotlin never calls most of
# them, so R8 would remove them.
-keepclassmembers class nacre.runtime.NacreRuntime {
    private void scheduleWakeup(double);
    private void postTask(long);
}
-keepclassmembers class nacre.runtime.NativeBridge {
    public <methods>;
}

# Host View subclasses and TouchInterceptable helpers looked up by name and constructed via JNI
# in *Gen.cpp. Kotlin never instantiates them directly, so R8 would otherwise optimize them away.
-keep class nacre.runtime.Nacre* extends android.view.View {
    <init>(android.content.Context);
    <methods>;
}
-keep class * implements nacre.runtime.TouchInterceptable {
    <init>(android.content.Context);
    <methods>;
}
-keep class nacre.runtime.TouchInterceptable {
    <methods>;
}
-keep class nacre.runtime.DrawingHelper {
    public static <methods>;
}
-keep class androidx.constraintlayout.widget.ConstraintLayout$LayoutParams {
    <init>(int, int);
    <init>(android.view.ViewGroup$LayoutParams);
    <fields>;
    <methods>;
}
-keep class androidx.recyclerview.widget.LinearLayoutManager {
    <init>(android.content.Context, int, boolean);
    <methods>;
}
-keep class androidx.recyclerview.widget.GridLayoutManager {
    <init>(android.content.Context, int, int, boolean);
    <methods>;
}
-keep class androidx.recyclerview.widget.StaggeredGridLayoutManager {
    <init>(int, int);
    <methods>;
}
-keep class nacre.runtime.NacreRecyclerAdapter {
    <methods>;
}
-keep class nacre.runtime.NacreClickableSpan {
    <methods>;
}
-keep class nacre.runtime.NacreRecyclerItemDecoration {
    <methods>;
}
-keep class nacre.runtime.NacreItemTouchCallback {
    <methods>;
}
-keep class nacre.runtime.ShareFileProvider {
    <init>();
    <methods>;
}
-keep class androidx.recyclerview.widget.DefaultItemAnimator {
    <init>();
    <methods>;
}
-keep class androidx.recyclerview.widget.LinearSnapHelper {
    <init>();
    <methods>;
}
-keep class androidx.recyclerview.widget.PagerSnapHelper {
    <init>();
    <methods>;
}
-keep class androidx.recyclerview.widget.SnapHelper {
    <methods>;
}
-keep class androidx.recyclerview.widget.DividerItemDecoration {
    <init>(android.content.Context, int);
    <methods>;
}
-keep class androidx.recyclerview.widget.StaggeredGridLayoutManager$LayoutParams {
    <init>(int, int);
    <init>(android.view.ViewGroup$LayoutParams);
    <methods>;
}

# The native methods: C++ exports them as Java_nacre_runtime_NacreRuntime_*, so the class name and
# the method names must stay.
-keepclasseswithmembernames,includedescriptorclasses class nacre.runtime.NacreRuntime {
    native <methods>;
}

# A Java exception reaches JS as an Error whose name is the exception's simple class name, whichever
# library threw it.
-keepnames class * extends java.lang.Throwable

# Native module providers: the runtime finds them by the class name in the app's manifest
# (<meta-data android:value="nacre.module.provider">) and takes a Kotlin object's INSTANCE or
# creates one through the constructor without arguments.
-keep class * implements nacre.runtime.NativeModuleProvider {
    public <init>();
    public static ** INSTANCE;
}

# Capability extension providers: discovered from manifest metadata at runtime creation
# (<meta-data android:value="nacre.extension.provider">).
-keep class * implements nacre.runtime.NacreExtensionProvider {
    public <init>();
    public static ** INSTANCE;
}
