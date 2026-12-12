import java.io.FileInputStream
import java.util.Properties

plugins {
    id("com.android.application")
    // Flutter Gradle Plugin harus diterapkan setelah plugin Android dan Kotlin.
    id("dev.flutter.flutter-gradle-plugin")
}

// Plugin google-services diterapkan HANYA bila konfigurasi Firebase sudah dipasang di
// android/app/google-services.json (langkah Ilham — lihat PANDUAN-NOTIFIKASI.md).
// Tanpa file itu build tetap berjalan; fitur notifikasi push nonaktif dengan aman.
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
}

// Signing rilis dibaca dari android/key.properties (TIDAK di-commit, lihat README).
val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(FileInputStream(keystorePropertiesFile))
}

android {
    namespace = "id.jimpitanrt.jimpitan_petugas"
    // compileSdk dinaikkan ke 37: pustaka Firebase terbaru (firebase_messaging 16.x)
    // mensyaratkan compileSdk minimal 37 (build CI gagal di assembleRelease tanpanya).
    // targetSdk tetap mengikuti Flutter — keduanya memang independen.
    compileSdk = 37
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        // Dibutuhkan flutter_local_notifications (API java.time di Android lama).
        isCoreLibraryDesugaringEnabled = true
    }

    defaultConfig {
        applicationId = "id.jimpitanrt.petugas"
        // NF-07: minimal Android 8.0 (API 26).
        minSdk = 26
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            if (keystorePropertiesFile.exists()) {
                keyAlias = keystoreProperties["keyAlias"] as String
                keyPassword = keystoreProperties["keyPassword"] as String
                storeFile = file(keystoreProperties["storeFile"] as String)
                storePassword = keystoreProperties["storePassword"] as String
            }
        }
    }

    buildTypes {
        release {
            if (keystorePropertiesFile.exists()) {
                signingConfig = signingConfigs.getByName("release")
            } else {
                // Tanpa key.properties build rilis memakai kunci debug — JANGAN dibagikan ke petugas.
                logger.warn("android/key.properties tidak ditemukan: APK rilis ditandatangani kunci debug.")
                signingConfig = signingConfigs.getByName("debug")
            }
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}
