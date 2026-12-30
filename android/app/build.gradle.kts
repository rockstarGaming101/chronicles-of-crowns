plugins {
    id("com.android.application")
}

val resolvedCompileSdk = (project.findProperty("androidCompileSdk") as String?)?.toIntOrNull() ?: 34
val resolvedTargetSdk = minOf(resolvedCompileSdk, 35)
val resolvedBuildTools = (project.findProperty("androidBuildToolsVersion") as String?)?.takeIf { it.isNotBlank() }

android {
    namespace = "com.chronicleofcrowns.game"
    compileSdk = resolvedCompileSdk
    if (resolvedBuildTools != null) {
        buildToolsVersion = resolvedBuildTools
    }

    defaultConfig {
        applicationId = "com.chronicleofcrowns.game"
        minSdk = 24
        targetSdk = resolvedTargetSdk
        versionCode = 3
        versionName = "3.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources {
        noCompress += listOf("woff2", "woff", "ttf", "png", "jpg", "jpeg", "webp", "svg", "json", "mp3", "ogg", "wav")
    }

    packaging {
        resources {
            excludes += setOf("/META-INF/{AL2.0,LGPL2.1}")
        }
    }
}

dependencies {
    // Intentionally empty: pure Android Framework hybrid WebView shell with zero external dependencies.
}
