# PHASE 5 — Skeleton & Rigging System

## الحالة
منفّذة برمجياً بالكامل مع الإبقاء على `CHARACTER_SCHEMA_VERSION = '3.1.0'`، ومعاملات التشريح الـ44، وبيانات المظهر (Phase 4)، وتوافق القوالب الثلاثة (`adult-male-v1`, `adult-female-v1`, `child-v1`). بانتظار التحقق على جهاز Android فعلي.

## الملفات الجديدة
- `src/domain/rigging/skeletonDefinition.js`: تعريف هرمي من **23 عظمة** (`Root`, `Pelvis`, `Spine`, `Chest`, `UpperChest`, `Neck`, `Head`, `LeftShoulder`, `RightShoulder`, `LeftUpperArm`, `RightUpperArm`, `LeftForearm`, `RightForearm`, `LeftHand`, `RightHand`, `LeftThigh`, `RightThigh`, `LeftCalf`, `RightCalf`, `LeftFoot`, `RightFoot`, `LeftToe`, `RightToe`).
- `src/domain/rigging/jointConstraints.js`: قيود دوران تشريحية (`min/max` بالراديان) لكل عظمة، وحالة الـ Rig (`createDefaultRigState`, `normalizeRigState`, `setBoneRotation`, `resetBoneRotation`, `resetAllBoneRotations`).
- `src/domain/rigging/posePresets.js`: 8 وضعيات معاينة واختبار للـ Rig (`neutral-standing`, `arms-out`, `arms-down`, `left-arm-raised`, `right-arm-raised`, `left-leg-raised`, `right-leg-raised`, `basic-sitting`).
- `src/domain/rigging/skinningWeights.js`: حساب أوزان الربط السلسة بتلاشي Gaussian حول مقاطع العظام بحد أقصى **4 تأثيرات لكل رأس** وتطبيع دقيق يساوي `1.0`.
- `src/domain/rigging/rigValidation.js`: أدوات التحقق من التسلسل الهرمي (منع الحلقات، جذر واحد، وجود جميع العظام المطلوبة) والتحقق من `skinIndices` و`skinWeights`.
- `src/engine/skeletonBuilder.js`: استخراج مواضع المفاصل الحقيقية من `characterRoot.userData.nodes` وإنشاء `THREE.Bone` و`THREE.Skeleton` مع حساب `boneInverses` وبناء طبقة إظهار العظام وكرات المفاصل القابلة للتحديد باللمس.
- `src/engine/riggingEngine.js`: ربط `THREE.SkinnedMesh` حقيقي بالهيكل العظمي، وتحديث الوضعيات لحظياً (`applyRigPose`)، والتخلص الآمن من الموارد (`disposeCharacterRig`) دون إنشاء سياق WebGL جديد.
- `src/features/rigging/RigEditor.js`: واجهة محرر الهيكل العظمي (إظهار/إخفاء العظام، 8 وضعيات معاينة، مجموعات العظام، العظمة المحددة وأصلها والعظام المرتبطة بها، منزلقات X/Y/Z بالدرجات، إعادة العظمة، إعادة إلى Bind Pose).
- `tests/phase5.test.mjs`: اختبارات المرحلة الخامسة.

## الملفات المعدّلة
- `src/domain/character.js`: ترحيل وحفظ `character.rig` باستخدام `normalizeRigState` وإضافة `updateCharacterRig` و`resetCharacterRig` دون تغيير `Schema 3.1.0`.
- `src/components/CharacterViewport.js`: ربط `buildCharacterRig` / `applyRigPose` / `disposeCharacterRig` واختيار المفاصل باللمس مع الحفاظ على عدم إعادة بناء المشهد أو إنشاء سياق WebGL إضافي.
- `src/i18n/translations.js`: إضافة ترجمات AR/EN كاملة للهيكل العظمي وتحديث الشارة إلى **المرحلة 5**.
- `App.js`: إضافة تبويب **الهيكل العظمي** ضمن مفتاح التبديل داخل الاستوديو (`التشريح / المظهر والخامات / الهيكل العظمي`) دون تغيير التبويبات السفلية.
- `docs/ROADMAP.md`: تحديث البند 5.

## ملاحظات تقنية وحدود المرحلة
- **أداء Android**: يُبنى `SkinnedMesh` فقط عند تفعيل وضع الهيكل العظمي أو إظهار العظام، ويُعاد تحريره (`disposeCharacterRig`) عند العودة إلى التعديل التشريحي لضمان سلاسة 60 FPS أثناء سحب المنزلقات.
- **عظام الأصابع والقدمين**: تم تضمين `LeftToe` و`RightToe`؛ أما عظام الأصابع الفرعية (Fingers) فمؤجلة لأن اليد الحالية ممثلة ككتلة تشريحية واحدة منخفضة المضلعات.
- **خارج نطاق المرحلة**: لم يُبدأ بنظام Animation الكامل (المرحلة 6)، أو تعبيرات الوجه (المرحلة 7)، أو صيغ تصدير 3D (المرحلة 8).
