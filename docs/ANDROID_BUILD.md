# Android Standalone APK Build Guide

## سبب خطأ `Unable to load script (index.android.bundle)`
يظهر هذا الخطأ عند تشغيل نسخة **Debug APK** (`assembleDebug`) خارج Metro bundler. نسخة Debug لا تُضمّن ملف `assets/index.android.bundle` داخل APK وتحاول الاتصال بـ `localhost:8081`.

## الحل المطبّق
1. **`eas.json`**:
   - `development`: Development Client APK (يحتاج Metro).
   - `preview`: **Standalone Release APK** (`:app:assembleRelease`) يعمل بدون Metro.
   - `production`: AAB مخصّص لمتجر Google Play.
2. **`metro.config.cjs`**:
   - إعداد Metro رسمي متوافق مع Expo SDK 54 و`"type": "module"` في `package.json`.
   - يضيف دعم امتدادات `cjs` و`mjs` لضمان تجميع حزم Three.js دون أخطاء.
3. **`.github/workflows/build-apk.yml`**:
   - يبني `assembleRelease` بدلاً من `assembleDebug`.
   - يتحقق تلقائياً من وجود `assets/index.android.bundle` داخل `app-release.apk`.

## خيارات البناء

### 1. عبر GitHub Actions (بدون Android Studio)
ارفع المشروع إلى فرع `main` على GitHub، ثم حمّل `nexus-character-engine-standalone-release-apk` من تبويب **Actions → Artifacts**.

### 2. عبر EAS Build
```bash
npm install
npx expo-doctor
npx expo install --check
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

### 3. البناء المحلي (عند توفر Android SDK وJava 17)
```bash
npm install --legacy-peer-deps
npx expo prebuild --platform android --non-interactive
cd android
./gradlew assembleRelease --no-daemon
unzip -l app/build/outputs/apk/release/app-release.apk | grep index.android.bundle
```
