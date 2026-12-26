plugins {
    id("com.android.library")
    // Delivery: android/scripts/build-maven.sh publishes the runtime into @nacrejs/android's
    // maven/ (a local Maven repository) with coordinates nacre:runtime, versioned per
    // runtimeVersion in packages/android/nacre-android.json
    `maven-publish`
}

android {
    namespace = "nacre.runtime"
    compileSdk = 37
    // The prebuilt V8 library was built with NDK r29, so this must be the same major version;
    // see scripts/fetch-v8.sh
    ndkVersion = "29.0.14206865"

    defaultConfig {
        minSdk = 30
        ndk {
            abiFilters += "arm64-v8a"
        }
        // What an app shrinking with R8 must keep (methods C++ calls by name, and so on). Goes into
        // the AAR, so it applies in both source and framework mode
        consumerProguardFiles("consumer-rules.pro")
        externalNativeBuild {
            cmake {
                arguments += "-DANDROID_STL=c++_static"
            }
        }
    }

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "4.1.2"
        }
    }

    sourceSets {
        getByName("main") {
            assets.directories += layout.buildDirectory.dir("generated/nacre-assets").get().asFile.path
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    publishing {
        singleVariant("release")
    }
}

// Where to publish and which version are passed in with -P by build-maven.sh; normal runtime builds
// do not use them
publishing {
    publications {
        register<MavenPublication>("release") {
            groupId = "nacre"
            artifactId = "runtime"
            version = providers.gradleProperty("nacre.version").getOrElse("0.0.0-dev")
            afterEvaluate { from(components["release"]) }
        }
    }
    repositories {
        maven {
            name = "nacre"
            url = uri(providers.gradleProperty("nacre.mavenDir").getOrElse(layout.buildDirectory.dir("maven").get().asFile.path))
        }
    }
}

// Built-in scripts: the ones from core/builtin/parts/ that Android currently uses, plus Android's
// own src/main/builtin/parts/, merged into nacre/parts/ in the package; the runtime runs them in
// file name order.
//
val corePartsInUse = listOf(
    "00-core.js",
    "05-dom-exception.js",
    "05-events.js",
    "06-websocket.js",
    "07-plain-data.js",
    "22-url.js",
    "23-fetch.js",
    "24-timer.js",
    "25-crypto.js",
    "26-intl.js",
    "27-intl-date.js",
    "27-intl-plural.js",
    "28-web-globals.js",
    "29-subtle-asymmetric.js",
    "29-subtle-b-okp.js",
    "29-subtle-crypto.js",
)

// Use Sync, not Copy: Copy does not delete old files in the target directory, so scripts removed
// from the list would stay in the package
val copyBuiltinParts by tasks.registering(Sync::class) {
    val coreParts = rootProject.file("../core/builtin/parts")
    val ownParts = file("src/main/builtin/parts")
    from(coreParts) { include(corePartsInUse) }
    from(ownParts) { include("*.js") }
    into(layout.buildDirectory.dir("generated/nacre-assets/nacre/parts"))
    // Files with the same name on both sides would overwrite each other and scramble the execution
    // order: fail right away
    duplicatesStrategy = DuplicatesStrategy.FAIL
    doFirst {
        val missing = corePartsInUse.filterNot { coreParts.resolve(it).exists() }
        check(missing.isEmpty()) { "core/builtin/parts is missing: $missing" }
    }
}

tasks.named("preBuild") { dependsOn(copyBuiltinParts) }

// Preserved white-box unit tests from the previous domain architecture; re-enable and adapt each
// test as its replacement domain is rebuilt under C++ bindgen.
tasks.withType(org.jetbrains.kotlin.gradle.tasks.KotlinCompile::class.java).configureEach {
    if (name.contains("UnitTest")) {
        exclude(
            "**/BiometricDomainTest.kt",
            "**/DrawingAndTouchValidationTest.kt",
            "**/WebViewDomainTest.kt",
        )
    }
}

dependencies {
    // Networking layer for fetch and WebSocket
    implementation("com.squareup.okhttp3:okhttp:5.5.1")
    // Web page preload scripts and messaging (WebViewDomain.kt): injecting before the page's
    // scripts and receiving messages only from the main document is beyond the system's built-in
    // WebView API. The two capabilities used need a recent enough WebView on the phone; the runtime
    // checks on the spot
    implementation("androidx.webkit:webkit:1.18.0")
    // ConstraintLayout. Its pom brings in appcompat, but ConstraintLayout itself uses none of its
    // classes (checked in the 2.2.2 bytecode), so it is excluded to keep AppCompat's styles and
    // resources out of the app
    implementation("androidx.constraintlayout:constraintlayout:2.2.2") {
        exclude(group = "androidx.appcompat")
    }
    // Lists: RecyclerView, the three layout managers, DiffUtil, DefaultItemAnimator
    // (ListDomain.kt). Its dependencies are core, customview and collection; no AppCompat
    implementation("androidx.recyclerview:recyclerview:1.4.0")
    // App layer: lifecycle, back, configuration changes, new intents and memory warnings all come
    // from ComponentActivity (AppDomain.kt). NacreActivity, the base class of the activities handed
    // to JS, extends it, and the host shell must extend NacreActivity, so it is exposed with api.
    // Same version as the host shell's
    api("androidx.activity:activity:1.12.4")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
