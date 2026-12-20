export const SUPPORTED_LANGUAGES = ['ar', 'en'];

const STRINGS = {
  ar: {
    brandSub: 'محرك الشخصيات ثلاثي الأبعاد',
    localBadge: 'مشروع محلي',
    phaseBadge: 'المرحلة 5.9 R2',
    languageToggle: 'EN',
    tabs: {
      studio: 'الاستوديو',
      characters: 'الشخصيات',
      animation: 'التحريك',
      export: 'التصدير'
    },
    viewport: {
      title: 'عارض ثلاثي الأبعاد',
      hintOrbit: 'اسحب للدوران · إصبعان للتكبير · اضغط لتحديد جزء',
      hintPan: 'اسحب لتحريك الكاميرا · إصبعان للتكبير',
      errorTitle: 'تعذر تشغيل عرض WebGL',
      errorBody: 'حدث خطأ أثناء تهيئة أو تحديث المشهد ثلاثي الأبعاد.',
      contextLost: 'تم فقدان سياق WebGL مؤقتاً.',
      retry: 'إعادة إنشاء المشهد'
    },
    camera: {
      orbit: 'دوران',
      pan: 'تحريك',
      front: 'أمام',
      side: 'جانب',
      back: 'خلف',
      reset: 'إعادة',
      zoomIn: 'تكبير',
      zoomOut: 'تصغير',
      custom: 'مخصص'
    },
    parts: {
      head: 'الرأس',
      torso: 'الجذع',
      arms: 'الذراعان',
      legs: 'الساقان'
    },
    dimensions: {
      width: 'العرض',
      height: 'الارتفاع',
      depth: 'العمق'
    },
    studio: {
      bodyParts: 'أجزاء المجسم',
      inspector: 'خصائص الجزء المحدد',
      selectedLabel: 'الجزء المختار',
      resetPart: 'إعادة ضبط الجزء',
      resetAll: 'إعادة ضبط الكل',
      prototypeNote: 'تعديل بارامتري حقيقي للجسم والوجه والأطراف — الملابس والشعر المتقدم وRigging في مراحل لاحقة.',
      activeCharacter: 'الشخصية النشطة',
      namePlaceholder: 'اسم الشخصية',
      statsCharacters: 'الشخصيات',
      statsParts: 'الأجزاء',
      statsStatus: 'الحالة',
      ready: 'جاهز',
      addCharacter: '+ إضافة شخصية'
    },
    characters: {
      title: 'إدارة الشخصيات',
      subtitle: 'تُحفظ بيانات الشخصيات حالياً داخل ذاكرة التطبيق أثناء الجلسة.',
      totalSuffix: 'شخصية',
      create: '+ إنشاء شخصية جديدة',
      active: 'نشط',
      open: 'فتح',
      delete: 'حذف',
      customBadge: 'معدّل',
      defaultBadge: 'افتراضي',
      minOneTitle: 'لا يمكن الحذف',
      minOneBody: 'يجب إبقاء شخصية واحدة على الأقل داخل المشروع.'
    },
    animation: {
      title: 'مساحة التحريك',
      roadmapBadge: 'خارطة الطريق',
      body: 'التحريك الحقيقي، والهيكل العظمي (Rigging)، وأدوات IK/FK، وتعبيرات الوجه خارج نطاق المرحلة الأولى ولم تُبنَ بعد. لن نضيف أزرار تشغيل وهمية قبل تنفيذ النظام الفعلي.',
      upcomingTitle: 'مراحل لاحقة',
      items: [
        'الهيكل العظمي وربط الجلد (Rigging & Skin Weights)',
        'عناصر التحكم IK / FK',
        'الخط الزمني والمفاتيح الحركية (Keyframes)',
        'تحريك تعبيرات الوجه (Facial Animation)'
      ]
    },
    editing: {
      title: 'محرر التخصيص التشريحي',
      controlsSuffix: 'ضوابط',
      resetSection: 'إعادة ضبط القسم',
      resetAll: 'إعادة ضبط الكل',
      groups: {
        body: 'الجسم',
        face: 'الوجه',
        arms: 'الذراعان',
        legs: 'الساقان'
      },
      params: {
        body: {
          bodyHeight: 'طول الجسم',
          overallBodyWidth: 'عرض الجسم العام',
          shoulderWidth: 'عرض الكتفين',
          chestWidth: 'عرض الصدر',
          chestDepth: 'عمق الصدر',
          waistWidth: 'عرض الخصر',
          waistDepth: 'عمق الخصر',
          hipWidth: 'عرض الحوض',
          pelvisWidth: 'عرض الورك السفلي',
          neckThickness: 'سُمك الرقبة',
          bodyProportions: 'تناسب الجذع والساقين'
        },
        face: {
          headWidth: 'عرض الرأس',
          headHeight: 'ارتفاع الرأس',
          headDepth: 'عمق الرأس',
          faceWidth: 'عرض الوجه',
          jawWidth: 'عرض الفك',
          chinLength: 'طول الذقن',
          cheekWidth: 'عرض الخدين',
          eyeSize: 'حجم العينين',
          eyeSpacing: 'المسافة بين العينين',
          eyePosition: 'موضع العينين',
          noseWidth: 'عرض الأنف',
          noseLength: 'طول الأنف',
          mouthWidth: 'عرض الفم',
          mouthPosition: 'موضع الفم',
          earSize: 'حجم الأذنين',
          earPosition: 'موضع الأذنين'
        },
        arms: {
          shoulderSize: 'حجم الكتف',
          upperArmLength: 'طول العضد',
          upperArmThickness: 'سُمك العضد',
          forearmLength: 'طول الساعد',
          forearmThickness: 'سُمك الساعد',
          wristSize: 'حجم المعصم',
          handSize: 'حجم اليدين',
          armPosition: 'موضع الذراعين'
        },
        legs: {
          thighLength: 'طول الفخذين',
          thighThickness: 'سُمك الفخذين',
          kneePosition: 'موضع الركبتين',
          shinLength: 'طول الساقين',
          shinThickness: 'سُمك الساقين',
          ankleSize: 'حجم الكاحلين',
          footLength: 'طول القدمين',
          footWidth: 'عرض القدمين',
          legPosition: 'موضع الساقين'
        }
      }
    },
    characterTypes: {
      male: 'رجل',
      female: 'امرأة',
      child: 'طفل'
    },
    creation: {
      title: 'إنشاء شخصية جديدة',
      subtitle: 'اختر نوع الشخصية والقالب الأساسي، ثم عاين المجسم ثلاثي الأبعاد قبل الإنشاء.',
      stepType: '1. نوع الشخصية',
      stepTemplates: '2. القوالب المتاحة',
      stepPreview: '3. المعاينة ثلاثية الأبعاد',
      stepName: '4. اسم الشخصية',
      namePlaceholder: 'أدخل اسم الشخصية...',
      heightLabel: 'الطول',
      ratioLabel: 'نسبة الرأس',
      versionLabel: 'الإصدار',
      templateSelected: 'محدد',
      createButton: 'إنشاء الشخصية وفتحها في المحرر',
      cancelButton: 'رجوع',
      metersUnit: 'م',
      missingNameNote: 'إذا تُرك الحقل فارغاً سيُستخدم اسم القالب الافتراضي.'
    },
    appearance: {
      modeAnatomy: 'التشريح',
      modeAppearance: 'المظهر والخامات',
      title: 'محرر المظهر والخامات',
      resetAppearance: 'إعادة ضبط المظهر',
      tabs: {
        skin: 'البشرة',
        hair: 'الشعر',
        facialHair: 'شعر الوجه',
        clothing: 'الملابس',
        footwear: 'الأحذية',
        accessories: 'الإكسسوارات',
        materials: 'الخامات'
      },
      skinTones: 'درجات البشرة',
      presets: 'قوالب جاهزة',
      color: 'اللون الأساسي',
      roughness: 'الخشونة',
      metalness: 'المعدنية',
      specular: 'اللمعان',
      opacity: 'الشفافية',
      hairStyle: 'تسريحة الشعر',
      hairLength: 'طول الشعر',
      hairColor: 'لون الشعر',
      beard: 'اللحية',
      mustache: 'الشارب',
      eyebrows: 'الحاجبان',
      notApplicable: 'غير مخصص لهذا القالب',
      top: 'الجزء العلوي',
      bottom: 'الجزء السفلي',
      outfit: 'طقم كامل',
      outfitActiveNote: 'الطقم الكامل يغطي القطع المنفصلة. اختر «بدون» لاستخدام القطع المنفصلة.',
      footwearStyle: 'نوع الحذاء',
      materialTarget: 'العنصر المستهدف',
      enabled: 'مفعّل',
      disabled: 'مخفي',
      targets: {
        skin: 'البشرة',
        hair: 'الشعر',
        top: 'الملابس العلوية',
        bottom: 'الملابس السفلية',
        outfit: 'الطقم الكامل',
        footwear: 'الحذاء',
        glasses: 'النظارات',
        watch: 'الساعة',
        hat: 'القبعة',
        cap: 'الكاب',
        necklace: 'القلادة',
        earrings: 'الأقراط',
        bag: 'الحقيبة'
      }
    },
    rig: {
      modeRig: 'الهيكل العظمي',
      title: 'محرر الهيكل العظمي والربط',
      showSkeleton: 'إظهار العظام',
      hideSkeleton: 'إخفاء العظام',
      bindPose: 'وضع الربط',
      posePresets: 'وضعيات المعاينة (اختبار الـ Rig)',
      boneGroups: 'مجموعات العظام',
      selectedBone: 'العظمة المحددة',
      resetBone: 'إعادة العظمة',
      parentLabel: 'الأصل',
      childrenLabel: 'المرتبطة',
      noneLabel: 'لا يوجد',
      groups: {
        core: 'الجذع',
        head: 'الرأس',
        leftArm: 'الذراع اليسرى',
        rightArm: 'الذراع اليمنى',
        leftLeg: 'الساق اليسرى',
        rightLeg: 'الساق اليمنى'
      },
      rotationAxis: {
        x: 'دوران X',
        y: 'دوران Y',
        z: 'دوران Z'
      }
    },
    export: {
      title: 'مركز التصدير',
      projectName: 'اسم المشروع',
      projectPlaceholder: 'اسم المشروع',
      jsonButton: 'تصدير بيانات المشروع (JSON)',
      jsonNote: 'يُصدّر هذا الزر ملف بيانات JSON يتضمن الشخصيات ونوعها ومعرّف القالب وتعديلات الجسم والوجه والأطراف وبيانات المظهر والخامات. لا يُصدّر ملف مجسم 3D في المرحلة الرابعة.',
      plannedTitle: 'صيغ مستقبلية (غير مفعّلة بعد)',
      plannedTag: 'مخطط',
      exportDoneTitle: 'تم إنشاء الملف',
      exportFailTitle: 'فشل التصدير',
      shareDialogTitle: 'تصدير ملف مشروع NEXUS',
      formats: {
        glb: 'GLB / glTF — صيغة التشغيل الرئيسية المخططة',
        obj: 'OBJ — مجسمات ثابتة',
        stl: 'STL — للطباعة ثلاثية الأبعاد',
        fbx: 'FBX — عبر معالج تحويل خلفي',
        blend: 'BLEND — عبر Blender Worker',
        usdz: 'USDZ — لمسار Apple AR'
      }
    }
  },
  en: {
    brandSub: '3D CHARACTER ENGINE',
    localBadge: 'LOCAL PROJECT',
    phaseBadge: 'PHASE 5.9 R2',
    languageToggle: 'AR',
    tabs: {
      studio: 'Studio',
      characters: 'Characters',
      animation: 'Animation',
      export: 'Export'
    },
    viewport: {
      title: '3D VIEWPORT',
      hintOrbit: 'Drag to orbit · Pinch to zoom · Tap to select part',
      hintPan: 'Drag to pan camera · Pinch to zoom',
      errorTitle: 'WebGL Viewport Error',
      errorBody: 'An error occurred while initializing or updating the 3D scene.',
      contextLost: 'WebGL context was temporarily lost.',
      retry: 'Rebuild Scene'
    },
    camera: {
      orbit: 'Orbit',
      pan: 'Pan',
      front: 'Front',
      side: 'Side',
      back: 'Back',
      reset: 'Reset',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      custom: 'Custom'
    },
    parts: {
      head: 'Head',
      torso: 'Torso',
      arms: 'Arms',
      legs: 'Legs'
    },
    dimensions: {
      width: 'Width',
      height: 'Height',
      depth: 'Depth'
    },
    studio: {
      bodyParts: 'Body Parts',
      inspector: 'Selected Part Inspector',
      selectedLabel: 'Selected',
      resetPart: 'Reset Part',
      resetAll: 'Reset All',
      prototypeNote: 'Real parametric body, face, and limb editing — clothing, advanced hair, and rigging are deferred to later phases.',
      activeCharacter: 'Active Character',
      namePlaceholder: 'Character name',
      statsCharacters: 'Characters',
      statsParts: 'Parts',
      statsStatus: 'Status',
      ready: 'Ready',
      addCharacter: '+ Add Character'
    },
    characters: {
      title: 'Character Manager',
      subtitle: 'Character data is currently stored in app memory for this session.',
      totalSuffix: 'TOTAL',
      create: '+ Create Character',
      active: 'ACTIVE',
      open: 'OPEN',
      delete: 'Delete',
      customBadge: 'Modified',
      defaultBadge: 'Default',
      minOneTitle: 'Cannot Delete',
      minOneBody: 'At least one character must remain in the project.'
    },
    animation: {
      title: 'Animation Workspace',
      roadmapBadge: 'ROADMAP',
      body: 'Real animation, rigging, IK/FK, and facial animation are outside Phase 1 scope and are not implemented yet. No placeholder playback buttons are shown.',
      upcomingTitle: 'Later Phases',
      items: [
        'Skeleton hierarchy & skin weights',
        'IK / FK controls',
        'Multi-track keyframe timeline',
        'Facial animation & blend shapes'
      ]
    },
    editing: {
      title: 'Parametric Character Editor',
      controlsSuffix: 'controls',
      resetSection: 'Reset Section',
      resetAll: 'Reset All',
      groups: {
        body: 'Body',
        face: 'Face',
        arms: 'Arms',
        legs: 'Legs'
      },
      params: {
        body: {
          bodyHeight: 'Body Height',
          overallBodyWidth: 'Overall Body Width',
          shoulderWidth: 'Shoulder Width',
          chestWidth: 'Chest Width',
          chestDepth: 'Chest Depth',
          waistWidth: 'Waist Width',
          waistDepth: 'Waist Depth',
          hipWidth: 'Hip Width',
          pelvisWidth: 'Pelvis Width',
          neckThickness: 'Neck Thickness',
          bodyProportions: 'Body Proportions'
        },
        face: {
          headWidth: 'Head Width',
          headHeight: 'Head Height',
          headDepth: 'Head Depth',
          faceWidth: 'Face Width',
          jawWidth: 'Jaw Width',
          chinLength: 'Chin Length',
          cheekWidth: 'Cheek Width',
          eyeSize: 'Eye Size',
          eyeSpacing: 'Eye Spacing',
          eyePosition: 'Eye Position',
          noseWidth: 'Nose Width',
          noseLength: 'Nose Length',
          mouthWidth: 'Mouth Width',
          mouthPosition: 'Mouth Position',
          earSize: 'Ear Size',
          earPosition: 'Ear Position'
        },
        arms: {
          shoulderSize: 'Shoulder Size',
          upperArmLength: 'Upper Arm Length',
          upperArmThickness: 'Upper Arm Thickness',
          forearmLength: 'Forearm Length',
          forearmThickness: 'Forearm Thickness',
          wristSize: 'Wrist Size',
          handSize: 'Hand Size',
          armPosition: 'Arm Position'
        },
        legs: {
          thighLength: 'Thigh Length',
          thighThickness: 'Thigh Thickness',
          kneePosition: 'Knee Position',
          shinLength: 'Shin Length',
          shinThickness: 'Shin Thickness',
          ankleSize: 'Ankle Size',
          footLength: 'Foot Length',
          footWidth: 'Foot Width',
          legPosition: 'Leg Position'
        }
      }
    },
    characterTypes: {
      male: 'Male',
      female: 'Female',
      child: 'Child'
    },
    creation: {
      title: 'Create New Character',
      subtitle: 'Choose a character type and base template, then preview the 3D mannequin before creating.',
      stepType: '1. Character Type',
      stepTemplates: '2. Available Templates',
      stepPreview: '3. 3D Preview',
      stepName: '4. Character Name',
      namePlaceholder: 'Enter character name...',
      heightLabel: 'Height',
      ratioLabel: 'Head Ratio',
      versionLabel: 'Version',
      templateSelected: 'Selected',
      createButton: 'Create & Open in Editor',
      cancelButton: 'Back',
      metersUnit: 'm',
      missingNameNote: 'Leave blank to use the template default name.'
    },
    appearance: {
      modeAnatomy: 'Anatomy',
      modeAppearance: 'Appearance',
      title: 'Appearance & Material Editor',
      resetAppearance: 'Reset Appearance',
      tabs: {
        skin: 'Skin',
        hair: 'Hair',
        facialHair: 'Facial Hair',
        clothing: 'Clothing',
        footwear: 'Footwear',
        accessories: 'Accessories',
        materials: 'Materials'
      },
      skinTones: 'Skin Tones',
      presets: 'Material Presets',
      color: 'Base Color',
      roughness: 'Roughness',
      metalness: 'Metallic',
      specular: 'Specular',
      opacity: 'Opacity',
      hairStyle: 'Hair Style',
      hairLength: 'Hair Length',
      hairColor: 'Hair Color',
      beard: 'Beard',
      mustache: 'Mustache',
      eyebrows: 'Eyebrows',
      notApplicable: 'Not applicable to this template',
      top: 'Top',
      bottom: 'Bottom',
      outfit: 'Full Outfit',
      outfitActiveNote: 'Full outfit overrides separates. Choose "None" to equip separates.',
      footwearStyle: 'Footwear Style',
      materialTarget: 'Target Surface',
      enabled: 'On',
      disabled: 'Off',
      targets: {
        skin: 'Skin',
        hair: 'Hair',
        top: 'Top',
        bottom: 'Bottom',
        outfit: 'Full Outfit',
        footwear: 'Footwear',
        glasses: 'Glasses',
        watch: 'Watch',
        hat: 'Hat',
        cap: 'Cap',
        necklace: 'Necklace',
        earrings: 'Earrings',
        bag: 'Bag'
      }
    },
    rig: {
      modeRig: 'Skeleton',
      title: 'Skeleton & Rig Editor',
      showSkeleton: 'Show Bones',
      hideSkeleton: 'Hide Bones',
      bindPose: 'Bind Pose',
      posePresets: 'Pose Previews (Rig Test)',
      boneGroups: 'Bone Groups',
      selectedBone: 'Selected Bone',
      resetBone: 'Reset Bone',
      parentLabel: 'Parent',
      childrenLabel: 'Connected',
      noneLabel: 'None',
      groups: {
        core: 'Core',
        head: 'Head',
        leftArm: 'Left Arm',
        rightArm: 'Right Arm',
        leftLeg: 'Left Leg',
        rightLeg: 'Right Leg'
      },
      rotationAxis: {
        x: 'Rotate X',
        y: 'Rotate Y',
        z: 'Rotate Z'
      }
    },
    export: {
      title: 'Export Center',
      projectName: 'Project Name',
      projectPlaceholder: 'Project name',
      jsonButton: 'Export Project Manifest (JSON)',
      jsonNote: 'Exports real JSON metadata including character type, template ID/version, and body/face/limb edits. Does not export 3D mesh geometry in Phase 3.',
      plannedTitle: 'Future Formats (Not Implemented)',
      plannedTag: 'PLANNED',
      exportDoneTitle: 'Export Created',
      exportFailTitle: 'Export Failed',
      shareDialogTitle: 'Export NEXUS Project Manifest',
      formats: {
        glb: 'GLB / glTF — primary planned runtime format',
        obj: 'OBJ — static mesh interchange',
        stl: 'STL — static 3D printing geometry',
        fbx: 'FBX — via conversion worker backend',
        blend: 'BLEND — via Blender worker backend',
        usdz: 'USDZ — Apple AR asset pipeline'
      }
    }
  }
};

export function getStrings(language = 'ar') {
  return STRINGS[language] || STRINGS.ar;
}

export function isRTL(language = 'ar') {
  return language === 'ar';
}
