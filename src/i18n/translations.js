export const SUPPORTED_LANGUAGES = ['ar', 'en'];

const STRINGS = {
  ar: {
    brandSub: 'محرك الشخصيات ثلاثي الأبعاد',
    localBadge: 'مشروع محلي',
    phaseBadge: 'المرحلة 2',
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
      prototypeNote: 'تعديل على مستوى المجموعات فقط — النحت التفصيلي للوجه والعضلات والملابس في مراحل لاحقة.',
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
    export: {
      title: 'مركز التصدير',
      projectName: 'اسم المشروع',
      projectPlaceholder: 'اسم المشروع',
      jsonButton: 'تصدير بيانات المشروع (JSON)',
      jsonNote: 'يُصدّر هذا الزر ملف بيانات JSON يتضمن الشخصيات ونوعها ومعرّف القالب وأبعادها الحالية. لا يُصدّر ملف مجسم 3D في المرحلة الثانية.',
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
    phaseBadge: 'PHASE 2',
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
      prototypeNote: 'Group-level proportions only — detailed face sculpting, muscles, and clothing are deferred to later phases.',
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
    export: {
      title: 'Export Center',
      projectName: 'Project Name',
      projectPlaceholder: 'Project name',
      jsonButton: 'Export Project Manifest (JSON)',
      jsonNote: 'Exports real JSON metadata including character type, template ID/version, and current proportions. Does not export 3D mesh geometry in Phase 2.',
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
