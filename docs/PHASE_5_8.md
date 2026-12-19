# Phase 5.8 — Character Geometry & Rig Synchronization

**الحالة:** مكتملة برمجياً (جميع الاختبارات الآلية ناجحة) — بانتظار البناء والتحقق الفعلي على هاتف Android  
**الثوابت المحفوظة:** `CHARACTER_SCHEMA_VERSION = '3.1.0'`، `ANIMATION_SCHEMA_VERSION = '1.0.0'`، 44 معامل تشريح، 23 عظمة، 3 قوالب (`adult-male-v1`, `adult-female-v1`, `child-v1`)، 10 حركات جاهزة (`Phase 6B`).  
**حالة المرحلة 6C:** `NOT STARTED`

---

## 1. المشكلات الأصلية

1. **عدم تزامن الملابس والشعر والإكسسوارات مع التعديلات التشريحية:**
   - عند تغيير عرض الصدر أو محيط/عمق الخصر أو عمق الحوض أو حجم الرأس أو مقاييس `adjustments` لأجزاء الجسم (`part:torso`, `part:head`, `part:arms`, `part:legs`)، لم تكن بعض الملابس (العلوية، السفلية، الأطقم الكاملة) أو الشعر أو الإكسسوارات تتكيف بالشكل الصحيح، مما يسبب اختراقاً أو فجوات أمامية/خلفية.
2. **عدم تزامن الهيكل العظمي وأوزان الربط:**
   - كان `skeletonBuilder.js` يبحث عن `nodes.arms.left.elbow` و`nodes.legs.left.hip` غير الموجودتين في `createHumanoid.js`، مما جعل عظمي الساعد (`LeftForearm`/`RightForearm`) وعظمي الفخذ (`LeftThigh`/`RightThigh`) يعتمدان على إزاحات ثابتة لا تتجاوب مع طول الأطراف أو نسب القالب.
   - لم تكن `appearance:clothing` (مثل جسم القميص، التنورة، الثوب، الياقة، القبعة الخلفية) معزولة بعظام محددة، فكانت تعود إلى `null` في `resolveAllowedBoneIds()` وتقبل التأثر بكل العظام الـ 23.
3. **إعادة بناء غير ضرورية للهيكل والمشهد أثناء سحب السلايدر:**
   - كان `CharacterViewport.js` يستدعي `disposeCharacterRig()` ثم `buildCharacterRig()` بالكامل مع كل حركة Slider في `morphs` أو `appearance`، بينما لم يكن تأثير `adjustments` يعيد مزامنة المظهر أو الهيكل أصلاً.

---

## 2. الأسباب الجذرية

- `appearanceRenderer.js` كان يقرأ `position`/`scale` المحلية فقط متجاهلاً مقاييس `part:*` الناتجة عن `applyBodyAdjustments()`، كما كان يستخدم أسطوانات وكرات دائرية تتجاهل عمق `Z` في الصدر/الخصر/الحوض/الرأس.
- `skeletonBuilder.js` لم يستخرج نقاط المرفق والورك من طرفي `upperArm`/`thigh` الفعليين، ولم يأخذ مقاييس `part:*` في الحسبان.
- `skinningWeights.js` لم يغطِّ قطع الملابس غير الموسومة بـ `rigBoneId` بقواعد عزل واضحة.
- `CharacterViewport.js` افتقد طبقة تنسيق موحدة مزودة بفحص التغييرات (`dirty-checking`) وتجميع التحديثات عبر `requestAnimationFrame`.

---

## 3. الحل المعماري والملفات الجديدة/المعدّلة

### ملفات جديدة
- `src/domain/characterSync.js` (Pure JS):
  - `computeEffectivePartScales()` و`computeEffectiveAnatomySnapshot()` لدمج جميع المعاملات الـ 44 ومقاييس `adjustments` عبر القوالب الثلاثة.
  - `computeEffectiveBoneBindPositions()` و`buildEffectiveBoneSegments()` لحساب مواضع العظام الـ 23 بدقة بما فيها المرفق والورك الفعليان.
  - `computeAppearanceFitMetrics()` لحساب المقاسات الإهليلجية (X/Y/Z) للملابس، الفستان، الثوب، الحزام، الياقة، القلادة، الشعر، القبعة، الحقيبة والأطراف.
  - `computeSyncSignatures()` و`classifySyncChanges()` لتخطي إعادة البناء غير الضرورية.
- `src/engine/characterSyncEngine.js`:
  - `synchronizeCharacter()` كمنسق موحد يطبق التغييرات الضرورية فقط دون إعادة إنشاء `Renderer` أو `Scene`.
- `tests/phase5_8.test.mjs`:
  - 10 اختبارات تغطي القوالب الثلاثة، الملابس، الشعر، الإكسسوارات، العظام الـ 23، أوزان الربط، العزل، فحص التغييرات، تنظيف الموارد، وثبات Schema.

### ملفات معدّلة
- `src/domain/rigging/skinningWeights.js`: عزل قطع الملابس (`torso-shell`, `skirt`, `robe`, `collar`, `hood`, `belt`, `stripe`, `footwear`) على عظامها التشريحية فقط مع الحفاظ على إصلاحات `BUG 02`.
- `src/engine/skeletonBuilder.js`: استخراج مواضع المرفق والورك الفعلية من `upperArm`/`thigh` مع مراعاة مقاييس `part:*`، وإضافة `updateSkeletonBindPositions()` للتحديث الموضعي للعظام مع حفظ واستعادة `rotation`.
- `src/engine/appearanceRenderer.js`: استخدام المقاييس الفعلية `effPos`/`effScale`، مطابقة عمق `Z` إهليلجياً في الملابس والأطقم والشعر والإكسسوارات، ووسم كل شبكة بـ `name` و`rigBoneId`/`partName`، وتعزيز `disposeGroup()` للتخلص من الخامات والمواد والهندسة والـ `textures`.
- `src/engine/riggingEngine.js`: إضافة `updateCharacterRigForGeometry()` للتحديث الموضعي للعظام وإعادة ربط `SkinnedMesh` بأمان مع التخلص من الهندسة القديمة فقط وحفظ الوضعية الحالية، وتتبع `syncStats`.
- `src/components/CharacterViewport.js`: ربط `synchronizeCharacter()` وتجميع تحديثات `morphs`/`appearance`/`adjustments` داخل `requestAnimationFrame` (`pendingSyncFrameRef`).
- `docs/ROADMAP.md` و`docs/PHASE_5_8.md`.

---

## 4. نتائج الاختبارات

- `npm test`: **11/11** ملفات اختبار، **57/57** عنصر TAP ناجح (`108` حالة اختبار فردية، `0` فشل)، شاملة:
  - `phase5_8.test.mjs`: **10/10** ناجح
  - `phase4.test.mjs`: **12/12** ناجح
  - `phase5.test.mjs`: **12/12** ناجح
  - `phase5_5.test.mjs`: **7/7** ناجح
  - `phase6a.test.mjs`: **18/18** ناجح
  - `phase6b.test.mjs`: **10/10** ناجح
  - `bug_fixes.test.mjs`: **6/6** ناجح (BUG 01–06)
  - `assets.test.mjs`: **5/5** ناجح
  - `phase1.test.mjs`: **10/10** ناجح
  - `phase2.test.mjs`: **9/9** ناجح
  - `phase3.test.mjs`: **9/9** ناجح

---

## 5. القيود المتبقية وما يحتاج إلى اختبار على Android

- هذه البيئة معزولة (Offline Node.js v18) ولا تحتوي على `node_modules` أو `Android SDK` أو `Gradle` أو هاتف فعلي، لذلك لم يتم بناء APK/AAB أو تشغيل معاينة WebGL الفعلية هنا.
- **ما يجب اختباره على جهاز Android فعلي بعد البناء:**
  1. سحب سلايدرات الصدر والخصر والحوض والأكتاف وطول الأطراف وحجم الرأس وملاحظة عدم اختراق الملابس أو انفصال الشعر/القبعة/النظارات في القوالب الثلاثة.
  2. اختبار الأداء واستجابة اللمس أثناء تحريك السلايدرات بسرعة مع تفعيل الهيكل العظمي (`showSkeleton = true`).
  3. التأكد من بقاء وضعية العظام الحالية (`Pose`) محفوظة بعد تغيير الأبعاد التشريحية.
  4. مراقبة استقرار الذاكرة عند التبديل المتكرر بين الملابس والقوالب.
