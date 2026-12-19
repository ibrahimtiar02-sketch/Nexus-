# NEXUS CHARACTER ENGINE — Phase 6A: Animation Domain Core & Validation

## 1. Architecture
طبقة `src/domain/animation/` مكتوبة بـ **Pure JavaScript** بالكامل بدون أي استيراد لـ `three` أو `react` أو `react-native`. تعمل مباشرة في Node.js وتوفر نموذج البيانات والتحقق والاستيفاء والتسلسل (JSON) قبل بناء محرك التشغيل في المراحل اللاحقة.

## 2. الملفات الجديدة والمعدّلة
### ملفات جديدة
- `src/domain/animation/animationConstants.js`: الإصدار (`1.0.0`)، حدود `frameRate` (`1–120`)، `INTERPOLATION_TYPES` (`STEP`, `LINEAR`, `SMOOTH`)، ثوابت Quaternion/Vector3.
- `src/domain/animation/animationTypes.js`: حراس الأنواع وعقود JSDoc.
- `src/domain/animation/animationInterpolation.js`: تطبيع Quaternion، SLERP، `smoothStep`، `sampleBoneTrack`، `sampleRootOffsetTrack`.
- `src/domain/animation/animationKeyframe.js`: `createKeyframe`، `createRootOffsetKeyframe`، `sortKeyframesByTime`.
- `src/domain/animation/animationClip.js`: `createAnimationClip`، `cloneAnimationClip`، `evaluateAnimationClip`.
- `src/domain/animation/animationValidation.js`: `validateBoneId` و`validateAnimationClip` (يُرجع `{ valid, errors, warnings }`).
- `src/domain/animation/animationSerialization.js`: `validateAnimationJSON`، `serializeAnimationClip`، `deserializeAnimationClip`.
- `src/domain/animation/index.js`: نقطة التصدير الموحدة.
- `tests/phase6a.test.mjs`: اختبارات المرحلة 6A.
- `docs/PHASE_6A.md`: هذه الوثيقة.

### ملفات معدّلة
- `docs/ROADMAP.md`: تحديث حالة Phase 6A كمكتملة برمجياً، وبقاء 6B–6F لم تبدأ.

## 3. بنية البيانات
### AnimationClip
- `id`: معرف فريد غير فارغ.
- `name`: اسم الحركة.
- `duration`: مدة الحركة بالثواني (`> 0`).
- `frameRate`: معدل الإطارات (`1–120`، افتراضي `30`).
- `loop`: قيمة منطقية.
- `tracks`: خريطة `boneId -> AnimationKeyframe[]`.
- `rootOffset`: مصفوفة اختيارية من `{ time, offset: { x, y, z }, interpolation }` مستقلة عن `rig.rotations` و`morphs`.
- `metadata`: كائن بيانات إضافية.
- `schemaVersion`: `'1.0.0'` (مستقل عن `CHARACTER_SCHEMA_VERSION = '3.1.0'`).

### Keyframe
- `time` (`>= 0` ولا يتجاوز `duration`).
- `boneId` (مُتحقَّق منه ضد الـ 23 عظمة الفعلية في `src/domain/rigging/skeletonDefinition.js`).
- `rotation`: Quaternion مُطبّع `{ x, y, z, w }`.
- `interpolation`: `STEP` | `LINEAR` | `SMOOTH`.
- `easing`: اختياري (`string | null`).

## 4. قواعد التحقق (`validateAnimationClip`)
يرفض بدون حذف صامت أي:
- `schemaVersion` غير مدعوم.
- `id` أو `name` فارغ.
- `duration <= 0` أو `NaN`/`Infinity`.
- `frameRate` خارج `1–120`.
- `boneId` غير موجود في الـ 23 عظمة.
- Keyframes مكررة للعظمة نفسها في الزمن نفسه أو خارج `duration`.
- Quaternion غير صالح (`NaN`, `Infinity`, طول صفري).
- نوع Interpolation غير معروف.
- `rootOffset` بإحداثيات غير منتهية.

ويُصدر تحذيرات (`warnings`) عند عدم ترتيب Keyframes أو عدم تطبيع Quaternion أو وجود مسار فارغ.

## 5. منطق الاستيفاء (Interpolation)
- **STEP**: يُبقي على قيمة Keyframe البداية حتى `t = 1`.
- **LINEAR**: Quaternion SLERP بأقصر مسار زاوي.
- **SMOOTH**: Quaternion SLERP مع `smoothstep(t) = t² (3 - 2t)`.

## 6. Known Limitations & ما تم تأجيله إلى 6B–6F
- لم يُبنَ بعد: **Motion Presets العشرة** (6B)، **Animation Runtime / Three.js AnimationMixer** (6C)، **Timeline & Keyframe UI** (6D)، **تخزين مكتبة الحركات على الجهاز** (6E)، **اختبار Android الفعلي** (6F).
- `rootOffset` بيانات فقط حالياً ولا يُطبَّق بعد على `Pelvis` أو `Root`.
