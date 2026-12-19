# PHASE 4 — Materials, Clothing, Hair & Appearance System

## الحالة
منفّذة برمجياً بالكامل (Schema الشخصية محفوظة عند `3.1.0` مع حقل `appearance` بإصدار `1.0.0` وترحيل آمن بدون فقدان بيانات للشخصيات الأقدم). بانتظار التحقق على جهاز Android فعلي.

## الملفات الجديدة
- `src/domain/appearanceMaterials.js`: 8 درجات بشرة، 11 قالب خامات PBR جاهز (بشرة طبيعية/ندية/مطفية، قطن، جينز، صوف، حرير، نسيج رياضي، جلد، معدني، زجاج مظلل)، لوحات ألوان، ونظام تسجيل قوالب خامات قابل للتوسعة (`registerMaterialPreset`).
- `src/domain/appearanceRegistry.js`: سجل أصول قابل للتوسعة لـ 9 فئات (الشعر، اللحية، الشارب، الحاجبان، القطع العلوية، القطع السفلية، الأطقم الكاملة، الأحذية، الإكسسوارات) مع توافق القوالب الثلاثة (`male`, `female`, `child`).
- `src/domain/appearance.js`: حالة المظهر الافتراضية، الترحيل الآمن (`normalizeAppearance`)، العزل الكامل لكل شخصية، ودوال التحديث غير المتغيرة (Immutable Updaters).
- `src/engine/appearanceRenderer.js`: محرك عرض ثلاثي الأبعاد إجرائي يبني مجسمات Three.js حقيقية للشعر وشعر الوجه والملابس والأحذية والإكسسوارات، ويطبق خامات PBR مباشرة على البشرة والأسطح، مع تنظيف آمن للذاكرة (`disposeGroup`).
- `src/features/appearance/AppearanceEditor.js`: واجهة محرر المظهر والخامات من 7 أقسام (البشرة، الشعر، شعر الوجه، الملابس، الأحذية، الإكسسوارات، الخامات) متوافقة مع الهوية البصرية الحالية وداعمة لـ AR RTL وEN LTR.
- `tests/phase4.test.mjs`: اختبارات الوحدة والتكامل للمرحلة الرابعة.

## الملفات المعدّلة
- `src/domain/character.js`: إضافة `appearance` إلى `createCharacter` و`normalizeCharacter`، ودوال `updateCharacterAppearance` و`resetCharacterAppearance` مع الإبقاء على `CHARACTER_SCHEMA_VERSION = '3.1.0'` ومعاملات التشريح الـ44 كما هي.
- `src/components/CharacterViewport.js`: ربط `applyAppearanceToHumanoid` عند الإنشاء، وتبديل القالب، وتغيير أي معامِل تشريحي، وتغيير المظهر.
- `src/i18n/translations.js`: إضافة نصوص المرحلة الرابعة كاملة بالعربية والإنجليزية وتحديث الشارة إلى المرحلة 4.
- `App.js`: إضافة مفتاح التبديل داخل الاستوديو (`التشريح` / `المظهر والخامات`) دون تغيير التبويبات السفلية أو ترتيبها، وتمرير `appearance` إلى العارض، وتضمينه في تصدير JSON.
- `docs/ROADMAP.md`: تحديث بند المرحلة الرابعة.

## الأصول ثلاثية الأبعاد ومصادرها وتراخيصها
- **جميع أصول المرحلة الرابعة الحالية** هي **هندسة ثلاثية الأبعاد إجرائية محلية (Procedural Three.js Geometry)** تُولَّد داخل المحرك مباشرة (`source: 'procedural-threejs'`, `license: 'Internal / MIT'`).
- لا توجد أي روابط إنترنت خارجية أو صور مسطحة بدلاً من مجسمات ثلاثية الأبعاد.
- بنية `src/domain/appearanceRegistry.js` مصممة لاستقبال حزم نماذج خارجية محلية (مثل `.glb` / `.gltf` مرخّصة) مستقبلاً دون إعادة كتابة المحرك.

## حدود المرحلة (لم يُبدأ بها بعد)
- Rigging & Skeleton (المرحلة 5)
- Animation & Facial Animation / Lip Sync (المرحلتان 6 و7)
- صيغ تصدير 3D (GLB / glTF / OBJ / STL / FBX / BLEND / USDZ) (المرحلة 8)
- نماذج GLB خارجية مصممة يدوياً (يتطلب توفير حزم مرخّصة في مرحلة أصول لاحقة)
