# NEXUS CHARACTER ENGINE — Phase 6B: Motion Presets Library

## 1. Architecture
مكتبة `src/domain/animation/presets/` مبنية بالكامل بـ **Pure JavaScript** فوق بنية `AnimationClip` و`Validator` التي أنشئت في Phase 6A، دون أي استيراد لـ `three` أو `react` أو `react-native`، ودون تعديل أي ملف من المراحل 1–6A.

### الملفات الجديدة
- `src/domain/animation/presets/presetFactory.js`: تحويل Euler إلى Quaternion مُطبّع مع احترام `JOINT_LIMITS` ومعايرة `rootOffset` بنسبة ارتفاع الحوض لكل قالب.
- `src/domain/animation/presets/presetDefinitions.js`: التعريف الكامل والمجمّد (`Object.freeze`) للحركات العشر.
- `src/domain/animation/presets/presetRegistry.js`: `getAllMotionPresets`, `getMotionPresetById`, `getMotionPresetsByCategory`, `createMotionPreset`, `validateMotionPreset`.
- `src/domain/animation/presets/index.js`: التصدير الموحد.
- `tests/phase6b.test.mjs`: اختبارات المرحلة 6B.
- `docs/PHASE_6B.md`: هذه الوثيقة.

### الملفات المعدّلة
- `docs/ROADMAP.md`: تحديد Phase 6B كمكتملة برمجياً فقط، وبقاء 6C–6F لم تبدأ.

## 2. قائمة الحركات العشر
| المعرّف الثابت | الاسم | الفئة | المدة (ث) | Loop | Root Offset | العظام الرئيسية |
|---|---|---|---|---|---|---|
| `motion.idle` | Idle | `idle` | `4.0` | نعم | خفيف (`+0.008m`) | `Pelvis`, `Spine`, `Chest`, `Head`, `Left/RightUpperArm` |
| `motion.walk` | Walking | `locomotion` | `1.2` | نعم | ارتداد (`-0.015/+0.025m`) | `Pelvis`, `Chest`, `Left/RightThigh`, `Left/RightCalf`, `Left/RightUpperArm`, `Left/RightForearm` |
| `motion.run` | Running | `locomotion` | `0.72` | نعم | ارتداد (`-0.02/+0.055m`) | `Spine`, `Pelvis`, `Left/RightThigh`, `Left/RightCalf`, `Left/RightUpperArm`, `Left/RightForearm` |
| `motion.jump` | Jumping | `action` | `1.5` | لا | نعم (`-0.18` إلى `+0.42m`) | `Spine`, `Left/RightThigh`, `Left/RightCalf`, `Left/RightUpperArm` |
| `motion.sit` | Sitting | `transition` | `1.6` | لا | نزول (`-0.34m`, `-0.06z`) | `Spine`, `Left/RightThigh`, `Left/RightCalf`, `Left/RightUpperArm`, `Left/RightForearm` |
| `motion.stand-up` | Standing Up | `transition` | `1.6` | لا | صعود (`-0.34m → 0`) | `Spine`, `Left/RightThigh`, `Left/RightCalf`, `Left/RightUpperArm`, `Left/RightForearm` |
| `motion.wave` | Waving | `gesture` | `2.0` | نعم | لا | `RightUpperArm`, `RightForearm`, `RightHand`, `Head` |
| `motion.talk` | Talking | `gesture` | `3.2` | نعم | لا | `Chest`, `Head`, `Left/RightUpperArm`, `Left/RightForearm` |
| `motion.turn-left` | Turning Left | `turn` | `1.2` | لا | لا | `Root`, `Pelvis`, `Chest`, `Head` |
| `motion.turn-right` | Turning Right | `turn` | `1.2` | لا | لا | `Root`, `Pelvis`, `Chest`, `Head` |

## 3. استراتيجية التوافق مع القوالب الثلاثة (Root Offset Scaling)
تعتمد جميع الحركات على دوران **Quaternion** نسبي مرتبط بأسماء العظام الفعلية الـ23. تُضرب إزاحة `rootOffset` بنسبة ارتفاع الحوض لكل قالب مقارنةً بـ `adult-male-v1` (`0.85m`):
- `adult-male-v1`: `1.0000`
- `adult-female-v1`: `0.80 / 0.85 = 0.9412`
- `child-v1`: `0.49 / 0.85 = 0.5765`

## 4. القيود المعروفة وما تم تأجيله
- هذه المرحلة مكتبة بيانات فقط — **لم يُنفَّذ** بعد: `Three.js AnimationMixer` أو التشغيل الحي أو واجهة `TimelineEditor` (Phase 6C–6E) أو الاختبار البصري على Android (Phase 6F).
- التحقق هنا رياضي وهيكلي في Node.js؛ المعاينة البصرية لضبط الإحساس الطبيعي بكل حركة تتم في Phase 6C/6F.
