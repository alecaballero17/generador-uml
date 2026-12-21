"""Prepare Flutter platform folders using the developer's local SDK."""
import argparse
import re
import shutil
import subprocess
from pathlib import Path


def prepare_platforms(output_dir, package_name, app_name):
    flutter = shutil.which("flutter") or shutil.which("flutter.bat")
    if not flutter:
        raise RuntimeError("Flutter SDK no disponible: se necesita para entregar proyectos web/Android/iOS completos")
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    scaffold = subprocess.run([flutter, "create", "--no-pub", "--platforms=web,android,ios", "--org", package_name, "--project-name", app_name, str(Path(output_dir).resolve())], capture_output=True, text=True, errors="replace", timeout=180)
    if scaffold.returncode:
        raise RuntimeError("No se pudo preparar Flutter: " + scaffold.stderr[-1000:])

    # Flutter 3.19 scaffolds Gradle 7 / Android Gradle Plugin 7 projects.
    # Those versions cannot run with the Java 21 runtime bundled by current
    # Android Studio installations, preventing a generated app from being
    # compiled into an APK.  Upgrade the Android build tooling after the
    # scaffold is created so the generated project builds on current SDKs.
    settings = Path(output_dir) / "android/settings.gradle"
    if settings.exists():
        settings_text = settings.read_text(encoding="utf-8")
        settings_text = settings_text.replace(
            'id "com.android.application" version "7.3.0" apply false',
            'id "com.android.application" version "8.4.2" apply false',
        ).replace(
            'id "org.jetbrains.kotlin.android" version "1.7.10" apply false',
            'id "org.jetbrains.kotlin.android" version "1.9.24" apply false',
        )
        settings.write_text(settings_text, encoding="utf-8")

    wrapper = Path(output_dir) / "android/gradle/wrapper/gradle-wrapper.properties"
    if wrapper.exists():
        wrapper_text = wrapper.read_text(encoding="utf-8")
        wrapper_text = wrapper_text.replace(
            "gradle-7.6.3-all.zip", "gradle-8.6-all.zip"
        )
        wrapper.write_text(wrapper_text, encoding="utf-8")

    # Pin Android API 21 and the NDK requested
    # by current Flutter plugins as well, so the generated APK has a
    # reproducible Android toolchain configuration.
    app_gradle = Path(output_dir) / "android/app/build.gradle"
    if app_gradle.exists():
        app_gradle_text = app_gradle.read_text(encoding="utf-8")
        app_gradle_text = app_gradle_text.replace(
            "ndkVersion flutter.ndkVersion",
            'ndkVersion "26.1.10909125"',
        ).replace(
            "minSdkVersion flutter.minSdkVersion",
            "minSdkVersion 21",
        )
        app_gradle.write_text(app_gradle_text, encoding="utf-8")

    manifest = Path(output_dir) / "android/app/src/main/AndroidManifest.xml"
    if manifest.exists():
        text = manifest.read_text(encoding="utf-8")
        text = re.sub(r'\s*<uses-permission android:name="android.permission.RECORD_AUDIO"\s*/>', '', text)
        if 'android.permission.INTERNET' not in text:
            text = text.replace('    <application', '    <uses-permission android:name="android.permission.INTERNET"/>\n    <application', 1)
        if 'android:usesCleartextTraffic' not in text:
            text = text.replace('<application', '<application android:usesCleartextTraffic="true"', 1)
        manifest.write_text(text, encoding="utf-8")
    import plistlib
    info = Path(output_dir) / "ios/Runner/Info.plist"
    if info.exists():
        data = plistlib.loads(info.read_bytes())
        data.pop('NSMicrophoneUsageDescription', None)
        data.pop('NSSpeechRecognitionUsageDescription', None)
        data.update(NSAppTransportSecurity={"NSAllowsLocalNetworking": True})
        info.write_bytes(plistlib.dumps(data))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Preparar plataformas Flutter desde código generado')
    parser.add_argument('--org', required=True)
    parser.add_argument('--name', required=True)
    args = parser.parse_args()
    prepare_platforms(Path(__file__).resolve().parent, args.org, args.name)
