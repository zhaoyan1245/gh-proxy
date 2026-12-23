export const ar = {
  nav: { home: 'الرئيسية', guide: 'الدليل', faq: 'الأسئلة الشائعة', api: 'واجهة API', docker: 'Docker', services: 'خدمات التسريع', lang: 'اللغة', themeDark: 'التبديل إلى المظهر الفاتح', themeLight: 'التبديل إلى المظهر الداكن', openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', backTop: 'العودة إلى الأعلى' },
  speed: {
    title: 'اختبار سرعة العقد',
    run: 'بدء الاختبار',
    rerun: 'إعادة الاختبار',
    running: 'جارٍ الاختبار…',
    current: 'العقدة الحالية',
    ping: 'زمن الاستجابة',
    download: 'سرعة التنزيل',
    testing: 'جارٍ الاختبار',
    waiting: 'في الانتظار',
    fail: 'غير متاح',
    note: 'زمن الاستجابة هو أفضل نتيجة من 3 فحوصات صحة، ويُقدَّر التنزيل عبر جلب 5MB من البيانات في الذاكرة. يعكس فقط وصلة الشبكة إلى كل عقدة، ويُشغَّل يدوياً دون تسجيل IP.',
  },
  services: [
    { to: '/', icon: 'github', title: 'تسريع GitHub', desc: 'وكيل لتنزيل Release وRaw وArchive وGist وClone' },
    { to: '/docker', icon: 'docker', title: 'صور Docker', desc: 'تسريع سحب Docker Hub وGHCR وGCR وQuay' },
    { to: '/npm', icon: 'npm', title: 'مرآة npm', desc: 'وكيل لبيانات الحزم وملفات tarball الخاصة بـ npm' },
    { to: '/sourceforge', icon: 'sourceforge', title: 'تنزيل SourceForge', desc: 'تحليل إعادة توجيه المرايا وتسريع الروابط المباشرة' },
    { to: '/opensheet', icon: 'sheets', title: 'تحويل Sheets إلى JSON', desc: 'تحويل Google Sheets العامة إلى JSON دون مصادقة' },
    { to: '/analytics', icon: 'analytics', title: 'إحصاءات الزيارات', desc: 'الطلبات الفورية ونسب الفئات واتجاه آخر 60 دقيقة' }
  ],
  hero: {
    title: 'GH-Proxy',
    subtitle: 'بوابة تسريع GitHub العالمية',
    tagline: 'الصق رابط المستودع لتحليل إصدارات Release وفروع المصدر وREADME وتنزيل الملفات بضغطة واحدة.',
    guide: 'ابدأ الآن',
    faq: 'الأسئلة الشائعة',
    docker: 'تسريع Docker'
  },
  eco: {
    title: 'منظومة تسريع متكاملة',
    cards: [
      { to: '/', icon: 'github', title: 'تسريع GitHub', desc: 'تنزيل Release وRaw وArchive وGist وClone عبر الوكيل.' },
      { to: '/docker', icon: 'docker', title: 'تسريع صور Docker', desc: 'تسريع سحب صور Docker Hub وGHCR وGCR وQuay.' },
      { to: '/npm', icon: 'npm', title: 'تسريع تبعيات npm', desc: 'وكيل لبيانات npm وملفات tarball مع الحفاظ على فحص السلامة.' },
      { to: '/sourceforge', icon: 'sourceforge', title: 'تنزيل SourceForge', desc: 'تحليل إعادة توجيه المرايا وتسريع الروابط المباشرة للملفات الكبيرة.' },
      { to: '/opensheet', icon: 'sheets', title: 'Google Sheets إلى JSON', desc: 'تحويل جدول Google Sheets العام إلى واجهة JSON دون مصادقة.' }
    ]
  },
  features: [
    { title: 'تمرير تدفقي', details: 'وكيل عكسي شفاف بالتمرير الكامل، يدعم استئناف Range والتنزيل متعدد الأجزاء.' },
    { title: 'دون تخزين بيانات', details: 'لا تخزين مؤقت ولا تعديل ولا تسجيل لمعاملات الطلب، وبيانات المستودعات الخاصة لا تُحفظ على القرص.' },
    { title: 'تغطية شاملة', details: 'Release وRaw وArchive وGist وGit Clone وGitHub REST API.' }
  ],
  guide: {
    title: 'دليل الاستخدام',
    toc: 'المحتويات',
    menu: 'قائمة المحتويات',
    sections: [
      {
        title: 'الاستخدام الأساسي',
        desc: 'أضف نطاق الموقع قبل أي رابط GitHub:',
        code: 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'
      },
      {
        title: 'أنواع الروابط المدعومة',
        table: [
          ['النوع', 'مثال'],
          ['ملف Release', 'https://gh.gpt6666.org/https://github.com/user/repo/releases/download/v1.0/x.zip'],
          ['ملف Raw', 'https://gh.gpt6666.org/https://raw.githubusercontent.com/user/repo/main/README.md'],
          ['أرشيف الفرع', 'https://gh.gpt6666.org/https://github.com/user/repo/archive/refs/heads/main.zip'],
          ['Gist', 'https://gh.gpt6666.org/https://gist.githubusercontent.com/user/xxxx/raw/...'],
          ['Git Clone', 'git clone https://gh.gpt6666.org/https://github.com/user/repo.git']
        ]
      },
      {
        title: 'إعادة كتابة Git عالمياً',
        desc: 'اجعل جميع عمليات استنساخ github.com تمر عبر الوكيل:',
        code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"'
      },
      {
        title: 'المستودعات الخاصة',
        desc: 'تحتاج المستودعات الخاصة إلى بيانات الاعتماد في الرابط. يُمرَّر ترويسة Authorization لاتصال واحد فقط ولا يُسجَّل أو يُخزَّن مؤقتاً على الحافة.',
        code: 'git clone https://user:TOKEN@gh.gpt6666.org/https://github.com/user/repo.git'
      },
      {
        title: 'مرجع سريع للأوامر',
        list: [
          'تنزيل أرشيف: curl -L -O "https://gh.gpt6666.org/https://github.com/…"',
          'استئناف التنزيل: wget -c "https://gh.gpt6666.org/…"',
          'استنساخ: git clone "https://gh.gpt6666.org/https://github.com/…"'
        ]
      },
      {
        title: 'مصادر GitHub الأخرى',
        desc: 'إلى جانب Release وRaw وArchive وGist وClone، تدعم الخدمة أيضاً أنواع المصادر التالية:',
        table: [
          ['النوع', 'القالب / المثال', 'الشرح'],
          ['رابط blob', '…/owner/repo/blob/الفرع/الملف', 'يُحوَّل تلقائياً إلى تنزيل raw لتجنب صفحة HTML الفارغة'],
          ['patch / diff', '…/commit/<hash>.patch · …/pull/<الرقم>.diff', 'ملفات نصية للترقيع يمكن تمريرها إلى git apply'],
          ['خلاصة Atom', '…/commits/الفرع.atom · …/releases.atom', 'خلاصات XML للالتزامات والإصدارات'],
          ['رابط gh.io المختصر', 'gh.io/<slug>', 'يتبع السيرفر إعادة التوجيه للوصول إلى المورد'],
          ['الصورة الرمزية / الصور', 'avatars.githubusercontent.com · opengraph.githubassets.com', 'صور المستخدمين وأغلفة OG للمستودعات']
        ]
      },
      {
        title: 'الوحدات الفرعية وحل المشكلات',
        desc: 'بعد ضبط insteadOf تُعاد كتابة روابط الوحدات الفرعية في .gitmodules تلقائياً:',
        code: 'git config --global url."https://gh.gpt6666.org/https://github.com/".insteadOf "https://github.com/"',
        list: [
          'إلغاء التسريع: git config --global --unset url."https://gh.gpt6666.org/https://github.com/".insteadOf',
          'استنساخ سطحي: git clone --depth 1 <رابط الوكيل>',
          'مزامنة الوحدات الفرعية: git submodule update --init --recursive'
        ]
      },
      {
        title: 'بادئات سجلات متعددة',
        desc: 'إلى جانب Docker Hub، تُوجَّه GHCR وGCR وQuay حسب البادئة إلى المصدر المقابل:',
        table: [
          ['السجل', 'البادئة', 'مثال على المرجع'],
          ['Docker Hub', '/v2/docker/', 'gh.gpt6666.org/v2/docker/nginx:latest'],
          ['GHCR', '/v2/ghcr/', 'gh.gpt6666.org/v2/ghcr/owner/app:tag'],
          ['GCR', '/v2/gcr/', 'gh.gpt6666.org/v2/gcr/project/app:tag'],
          ['Quay', '/v2/quay/', 'gh.gpt6666.org/v2/quay/user/app:tag']
        ]
      },
      {
        title: 'بيئات النشر الأخرى',
        desc: 'استبدل مراجع الصور مباشرة في Dockerfile وCompose وK8s وPodman:',
        code: '# Dockerfile\nFROM gh.gpt6666.org/v2/docker/node:20-alpine\n\n# docker-compose.yml\nimage: gh.gpt6666.org/v2/docker/redis:alpine\n\n# Podman\npodman pull gh.gpt6666.org/v2/docker/nginx:alpine'
      },
      {
        title: 'مرآة تبعيات npm',
        nodeTable: true,
        desc: 'يوفر الموقع وكيل npm registry للقراءة فقط. وجّه الـ registry إلى /npm/ ليُمرَّر كل من البيانات وملفات tarball عبر العقدة الرئيسية في هونغ كونغ مع الحفاظ على dist.integrity كما هو؛ راجع صفحة npm (/npm) لأمثلة جاهزة للنسخ. تُقدَّم هذه الواجهة من العقدة الرئيسية gh.gpt6666.org فقط، ولا تدعم عقدة حافة Cloudflare مسار /npm حالياً.',
        table: [
          ['الحالة', 'الأمر / الإعداد'],
          ['تعيين عام', 'npm config set registry https://gh.gpt6666.org/npm/'],
          ['تنزيل واحد', 'npm install --registry=https://gh.gpt6666.org/npm/'],
          ['ملف .npmrc للمشروع', 'registry=https://gh.gpt6666.org/npm/'],
          ['نطاق واحد فقط', '@your-scope:registry=https://gh.gpt6666.org/npm/'],
          ['التحقق من إصدار', 'npm view nanoid version --registry=https://gh.gpt6666.org/npm/'],
          ['استعادة الرسمي', 'npm config set registry https://registry.npmjs.org/']
        ],
        list: [
          'عيِّن أيضاً audit=false وfund=false في ملف .npmrc للمشروع. هذه مرآة للقراءة فقط: عمليات login وpublish وaudit الكتابية تعيد 405، لكن تثبيت التبعيات لا يتأثر.',
          'الملفات التنفيذية الجاهزة التي تنزّلها esbuild أو puppeteer أو electron أو node-sass أثناء postinstall لا تمر عبر الـ registry؛ اضبط مراياها الثنائية وفق وثائق كل مشروع.',
          'الحزم ذات النطاق (مثل @babel/core) وnpm ci وملفات القفل تعمل بشكل طبيعي؛ تُمرَّر ملفات tarball ولا تُخزَّن على القرص.'
        ]
      },
      {
        title: 'عقد التسريع',
        nodeTable: true,
        desc: 'تعمل الخدمة على عقدتين تدعمان بعضهما، وطريقة الاستخدام وتنسيق الروابط متطابقة:',
        table: [
          ['العقدة', 'العنوان', 'الدور'],
          ['العقدة الرئيسية (VPS هونغ كونغ)', 'gh.gpt6666.org', 'اتصال مباشر بالمصدر، المدخل الافتراضي، دون وكيل Cloudflare'],
          ['عقدة الحافة (Cloudflare Worker)', 'cf-proxy.gpt6666.org', 'ترحيل حافة CF، احتياطي عند تعذر العقدة الرئيسية']
        ]
      }
    ]
  },
  docker: {
    title: 'مرآة Docker Hub',
    subtitle: 'سجّل هذا الموقع كمرآة لسجل Docker لتوجيه docker pull عبر الوكيل',
    mirrorLabel: 'نقطة نهاية المرآة',
    backupLabel: 'عقدة الحافة الاحتياطية (Cloudflare Worker)',
    daemonTitle: 'إعداد daemon.json',
    daemonDesc: 'حرّر /etc/docker/daemon.json (أنشئه إن لم يكن موجوداً) وأضف registry-mirrors:',
    restartTitle: 'إعادة تشغيل Docker',
    restartDesc: 'أعد تشغيل الخدمة بعد الحفظ:',
    restartCmd: 'sudo systemctl restart docker',
    verifyTitle: 'التحقق من العمل',
    verifyDesc: 'شغّل الأمر التالي؛ ظهور قائمة Registry Mirrors يعني أن الإعداد فعّال:',
    verifyCmd: 'docker info | grep -A5 "Registry Mirrors"',
    usageTitle: 'استخدام السحب',
    usageTable: [
      ['النوع', 'الأمر'],
      ['صورة رسمية', 'docker pull nginx'],
      ['صورة مستخدم', 'docker pull user/repo:tag'],
      ['تثبيت وسم', 'docker pull nginx:1.27']
    ],
    notes: [
      'Docker Hub فقط؛ السجلات الأخرى خارج النطاق.',
      'للصور الخاصة شغّل docker login على جهازك أولاً؛ تبقى بيانات الاعتماد لدى عميل Docker ولا تُخزَّن هنا.',
      'تُمرَّر الطبقات دون تخزين مؤقت على القرص في هذا الموقع، وتبقى بيانات manifest في الذاكرة لفترة قصيرة فقط.'
    ],
    copy: 'نسخ',
    copied: 'تم النسخ'
  },
  npm: {
    title: 'مرآة npm',
    subtitle: 'وجّه سجل npm إلى هذا الموقع لتُمرَّر بيانات الحزم وملفات tarball عبر العقدة الرئيسية في هونغ كونغ مع بقاء فحص السلامة دون تغيير.',
    endpointLabel: 'نقطة نهاية السجل (العقدة الرئيسية)',
    endpointNote: 'تولّد عمليات npm install زيارات tarball كثيفة؛ تُقدَّم هذه الواجهة من VPS هونغ كونغ فقط. لا تدعم عقدة حافة Cloudflare مسار /npm حالياً.',
    steps: [
      {
        id: 'set',
        title: 'التعيين كسجل افتراضي عام',
        desc: 'اكتبه مرة واحدة في إعدادات npm العامة؛ تستخدمه كل عمليات npm install لاحقاً:',
        code: 'npm config set registry https://gh.gpt6666.org/npm/'
      },
      {
        id: 'once',
        title: 'الاستخدام لعملية تثبيت واحدة',
        desc: 'دون تغيير عام؛ يُطبَّق على هذا الأمر فقط:',
        code: 'npm install --registry=https://gh.gpt6666.org/npm/'
      },
      {
        id: 'rc',
        title: 'إضافة .npmrc للمشروع',
        desc: 'أضف .npmrc في جذر المشروع لاستخدامه تلقائياً من الفريق وCI. هذه مرآة للقراءة فقط، لذا عطّل طلبات audit/fund الكتابية:',
        code: 'registry=https://gh.gpt6666.org/npm/\naudit=false\nfund=false'
      },
      {
        id: 'scope',
        title: 'توجيه نطاق واحد فقط',
        desc: 'أبقِ السجل الافتراضي ووجّه نطاقاً واحداً إلى هنا (إعدادات مختلطة):',
        code: '; .npmrc\n@your-scope:registry=https://gh.gpt6666.org/npm/'
      },
      {
        id: 'verify',
        title: 'التحقق من الاتصال والبيانات',
        desc: 'إرجاع رقم إصدار يعني أن مسار البيانات يعمل:',
        code: 'npm ping --registry=https://gh.gpt6666.org/npm/\nnpm view nanoid version --registry=https://gh.gpt6666.org/npm/'
      },
      {
        id: 'restore',
        title: 'استعادة السجل الرسمي',
        desc: 'العودة إلى سجل npm الرسمي:',
        code: 'npm config set registry https://registry.npmjs.org/'
      }
    ],
    binaryTitle: 'قيود الملفات التنفيذية الأصلية',
    binaryDesc: 'تُنزَّل الملفات التنفيذية الجاهزة لحزم مثل esbuild وpuppeteer وelectron وnode-sass من شبكات CDN أو إصدارات GitHub أثناء سكربتات postinstall؛ ليست بيانات registry أو tarball ولا تمر عبر هذا الوكيل. راجع المرايا التي توفرها npmmirror ووثائق كل مشروع لمعرفة متغيرات البيئة الدقيقة:',
    binaryUrl: 'https://registry.npmmirror.com/-/binary/',
    binaryLink: 'عرض مرآة الملفات التنفيذية npmmirror ↗',
    notes: [
      'تدعم الخدمة بيانات الحزم العامة وتنزيل tarball فقط؛ لا تدعم login أو publish أو الحزم الخاصة أو طلبات audit الكتابية.',
      'تُمرَّر dist.integrity وshasum دون تغيير، لذا يتحقق npm من سلامة الحزمة محلياً.',
      'تُجلب البيانات مباشرة من registry.npmjs.org مع تخزين مؤقت قصير لمدة 60 ثانية؛ وتُمرَّر ملفات tarball دون حفظها على القرص.',
      'شجرات التبعيات الكبيرة تستهلك نطاق العقدة الرئيسية؛ في CI يُفضَّل استخدام .npmrc للمشروع مع npm ci بدلاً من تغيير الإعداد العام.'
    ],
    copy: 'نسخ',
    copied: 'تم النسخ'
  },
  converter: {
    title: 'محوّل الأوامر من الروابط',
    placeholder: 'الصق رابط GitHub، مثل github.com/owner/repo/archive/refs/heads/main.zip',
    empty: 'الصق رابطاً لإنشاء أمر التسريع',
    copy: 'نسخ', copied: 'تم النسخ',
    examplesLabel: 'أمثلة: ',
    tabs: { direct: 'مباشر', clone: 'Git Clone', wget: 'Wget', curl: 'cURL' },
    examples: [
      { label: 'ملف Release', url: 'https://github.com/AdguardTeam/AdGuardHome/releases/download/v0.107.43/AdGuardHome_linux_amd64.tar.gz' },
      { label: 'أرشيف المصدر', url: 'https://github.com/facebook/react/archive/refs/heads/main.zip' },
      { label: 'ملف Raw', url: 'https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh' },
      { label: 'Git clone', url: 'https://github.com/torvalds/linux.git' }
    ]
  },
  dconv: {
    placeholder: 'اسم الصورة، مثل nginx:latest أو ghcr.io/owner/app:tag',
    empty: 'أدخل صورة لإنشاء مرجع التسريع',
    copy: 'نسخ', copied: 'تم النسخ',
    examplesLabel: 'أمثلة: ',
    tabs: { pull: 'docker pull', podman: 'Podman', raw: 'المرجع' },
    examples: [
      { label: 'nginx:latest', url: 'nginx:latest' },
      { label: 'redis:alpine', url: 'redis:alpine' },
      { label: 'node:20-alpine', url: 'node:20-alpine' },
      { label: 'نموذج GHCR', url: 'ghcr.io/owner/app:tag' }
    ]
  },
  sf: {
    title: 'مرآة SourceForge',
    subtitle: 'تحليل إعادة توجيه مرايا SourceForge دون قفزات متكررة أو تقييد، والوصول المباشر إلى أقرب عقدة حافة.',
    placeholder: 'الصق رابط ملف SourceForge، مثل downloads.sourceforge.net/project/sevenzip/...',
    empty: 'الصق رابطاً لإنشاء رابط مباشر مسرَّع',
    copy: 'نسخ', copied: 'تم النسخ',
    examplesLabel: 'الأكثر شهرة: ',
    tabs: { direct: 'مباشر', wget: 'Wget', curl: 'cURL' },
    examples: [
      { label: '7-Zip', url: 'https://sourceforge.net/projects/sevenzip/files/latest/download' },
      { label: 'Rufus', url: 'https://sourceforge.net/projects/rufus-usb/files/latest/download' },
      { label: 'KeePass', url: 'https://sourceforge.net/projects/keepass/files/latest/download' },
      { label: 'MinGW-w64', url: 'https://sourceforge.net/projects/mingw-w64/files/latest/download' }
    ],
    notesTitle: 'ملاحظات',
    notes: [
      'تدعم صفحات تنزيل ملفات المشروع (/projects/…/files/…/download) والروابط المباشرة downloads.sourceforge.net.',
      'يتبع الوكيل إعادة توجيه المرايا إلى أقرب عقدة؛ وتدعم الملفات الكبيرة الاستئناف والتنزيل المجزأ.',
      'تُمرَّر الملفات القابلة للتنزيل العامة فقط؛ صفحات وصف المشروع (HTML) غير مدعومة.'
    ],
    parseTitle: 'تصفح ملفات المشروع',
    parseSubtitle: 'الصق صفحة مشروع SourceForge أو رابط ملف لعرض المجلدات والملفات القابلة للتنزيل والروابط المسرَّعة.',
    parsePlaceholder: 'الصق رابط مشروع، مثل sourceforge.net/projects/sevenzip/files/',
    parseBtn: 'تحليل المشروع',
    parsing: 'جارٍ التحليل…',
    colName: 'الاسم', colSize: 'الحجم', colDate: 'آخر تعديل', colDownloads: 'التنزيلات',
    dir: 'مجلد', file: 'ملف',
    download: 'تنزيل',
    openDir: 'فتح المجلد',
    parent: 'المجلد الأعلى',
    emptyItems: 'لا توجد ملفات قابلة للتنزيل في هذا المجلد',
    errBlocked: 'حجب SourceForge طلب الخادم مؤقتاً، يُرجى المحاولة لاحقاً',
    errFail: 'فشل التحليل، تحقق من الرابط وأعد المحاولة',
    rssNote: 'أحدث الإصدارات من خلاصة RSS الرسمية. يمكن تصفح الإصدارات الأقدم وشجرة المجلدات الكاملة عبر رابط مجلد محدد.',
    crumbHome: 'الجذر',
    parseNote: 'ملاحظة: يعرض تحليل SourceForge الملفات وروابط التنزيل تحت مجلد Files؛ أما الكود المصدري فيوجد في مستودع Git/SVN للمشروع ويحتاج إلى استنساخ منفصل. يتبع README والوثائق الملفات المقابلة في القائمة.'
  },
  sheet: {
    title: 'OpenSheet تحويل Sheets إلى JSON',
    subtitle: 'حوّل جدول Google Sheets العام إلى واجهة JSON خفيفة دون مصادقة Google Cloud أو مفتاح API.',
    idLabel: 'رابط الجدول أو معرف Spreadsheet',
    idPlaceholder: 'الصق الرابط أو المعرف بين /d/ و/edit',
    sheetLabel: 'اسم الورقة أو فهرسها (اختياري)',
    sheetPlaceholder: 'مثل list أو 1',
    rawLabel: 'القيم الخام',
    go: 'إنشاء ومعاينة', loading: 'جارٍ التحميل…',
    copy: 'نسخ', copied: 'تم النسخ',
    error: 'فشل الجلب', errorEmpty: 'الصق رابط الجدول أو معرفه أولاً', empty: 'لا توجد بيانات في الجدول',
    stepsTitle: 'ثلاث خطوات',
    steps: [
      'انقر على مشاركة في Google Sheets واضبط الوصول على «أي شخص لديه الرابط يمكنه العرض».',
      'استخرج المعرف الموجود بين /d/ و/edit من شريط العنوان والصقه أعلاه.',
      'استخدم رابط API الناتج للحصول على كائنات صفوف JSON نظيفة لتطبيقك أو واجهتك.'
    ]
  },
  faq: {
    title: 'الأسئلة الشائعة',
    toc: 'المحتويات',
    menu: 'قائمة المحتويات',
    items: [
      {
        q: 'لماذا تبدو صفحة Releases فارغة عند فتحها؟',
        a: 'المسار /releases/tag/... صفحة ويب من GitHub (HTML). تقدم هذه الخدمة ملفات قابلة للتنزيل فقط وليس صفحات الويب؛ أنماط الصفحة وسكربتاتها وطلبات API لا تمر عبر الوكيل، لذا تظهر هيكل فارغ فقط. اقرأ ملاحظات الإصدار مباشرة على GitHub، وللملفات استخدم رابط ملف بالشكل /releases/download/الإصدار/الملف مع إضافة نطاق الموقع قبله.'
      },
      {
        q: 'هل يعمل الاستئناف والتنزيل متعدد الخيوط؟',
        a: 'نعم. تُمرَّر ترويسات Range كما هي، لذا تعمل wget -c وأجزاء aria2؛ وتعيد الاستجابة 206 Partial Content مع Content-Range.'
      },
      {
        q: 'لماذا الخدمة بطيئة أو تعيد 429؟',
        a: 'تضع GitHub حدوداً حسب IP الخروج. تُقيَّد الطلبات المجهولة في أوقات الذروة (403 / 429). تجنب أوقات الذروة، أو أضف Token شخصياً لـ api.github.com لرفع الحصة، أو استخدم أجزاء متوازية للملفات الكبيرة.'
      },
      {
        q: 'هل الخدمة آمنة للمستودعات الخاصة؟',
        a: 'يمرر الوكيل البيانات دون حفظ جسم الطلب. لا تُكتب الطلبات الحاملة للتوكن في التخزين المؤقت على الحافة. لا تشارك روابط تحتوي بيانات اعتماد في صفحات عامة.'
      },
      {
        q: 'ما الذي يُخزَّن مؤقتاً؟',
        a: 'فقط طلبات GET العامة التي تعيد 200، دون Range أو Authorization، وضمن حدود الحجم. لا تُخزَّن المستودعات الخاصة وطلبات Range مؤقتاً.'
      },
      {
        q: 'ما المصادر المدعومة؟',
        a: 'GitHub: ملفات Release وRaw وArchive وGist وREST API والصور الرمزية وصور المستودعات؛ Docker: صور Docker Hub وGHCR وGCR وQuay؛ npm: تسريع قراءة فقط لبيانات الحزم العامة وملفات tarball عبر /npm/؛ إضافة إلى وكيل تنزيل SourceForge وتحويل Google Sheets العامة إلى JSON. تصفح ويب GitHub وملفات Actions artifacts وصفحات المستودعات الخاصة خارج النطاق.'
      },
      {
        q: 'سحب الصور يعيد 401 / 403، ماذا أفعل؟',
        a: 'تُسحب الصور العامة مجهولة. تعني 401 عادةً غياب بادئة library/ أو صورة غير منشورة؛ وتعني 403 أن الصورة خاصة أو تحتاج تسجيل دخول. للصور الخاصة نفّذ docker login في المصدر أولاً ثم استخدم المرآة؛ لا يخزن هذا الموقع بيانات اعتمادك أبداً. مراجع GHCR / GCR / Quay تحتاج بادئة السجل (راجع «بادئات سجلات متعددة» في الدليل).'
      },
      {
        q: 'كيف أوجّه npm install عبر هذه المرآة؟',
        a: 'وجّه سجل npm إلى https://gh.gpt6666.org/npm/: شغّل npm config set registry https://gh.gpt6666.org/npm/ عاماً، أو أضف --registry=https://gh.gpt6666.org/npm/ لعملية واحدة، أو اكتب registry=https://gh.gpt6666.org/npm/ في ملف .npmrc للمشروع. راجع صفحة npm (/npm) وقسم «مرآة تبعيات npm» في الدليل لأمثلة كاملة. تُقدَّم هذه الواجهة من العقدة الرئيسية في هونغ كونغ فقط، ولا تدعمها عقدة حافة Cloudflare بعد.'
      },
      {
        q: 'لماذا لا تُسرَّع ملفات esbuild / puppeteer / electron التنفيذية؟',
        a: 'تُنزَّل ملفاتها التنفيذية الجاهزة من شبكات CDN أو إصدارات GitHub أثناء postinstall، وليست بيانات npm أو ملفات tarball، لذا لا يغطيها وكيل السجل. اضبط مرآة الملفات التنفيذية لكل مشروع وفق وثائقه؛ وتبقى تبعيات JavaScript العادية تمر عبر هذا الموقع.'
      },
      {
        q: 'npm يظهر فشل audit أو 405؛ هل يمكن النشر أو استخدام الحزم الخاصة؟',
        a: 'هذه مرآة للقراءة فقط للحزم العامة؛ لا تدعم login أو publish أو الحزم الخاصة أو طلبات audit الكتابية وتعيد 405. فشل audit بعد التثبيت تحذير فقط ولا يؤثر على التثبيت؛ عيّن audit=false وfund=false في .npmrc لإسكاته. عُد إلى السجل الرسمي لاستخدام npm publish أو login أو الحزم الخاصة.'
      },
      {
        q: 'الملفات الكبيرة تنقطع أو تنتهي مهلتها',
        a: 'يُفضَّل استخدام wget -c أو aria2 للاستئناف والأجزاء المتوازية؛ تُمرَّر Range كما هي. أعد المحاولة إذا أعاد المصدر ضبط الاتصال. لا تشارك روابط تنزيل خاصة تحتوي توكنات علناً.'
      }
    ]
  },
  about: {
    title: 'حول الخدمة',
    sections: [
      {
        title: 'نظرة عامة',
        paras: ['هذا الموقع مرآة ووكيل موارد مفتوح المصدر ومحايد للمطورين والباحثين والصيانة. يعالج مشكلات شائعة مثل فشل تنزيل GitHub Release وتباطؤ استنساخ المصادر وانتهاء مهل سحب صور الحاويات وبطء تنزيل SourceForge وصعوبة الوصول إلى الجداول العامة بسبب تقلبات التوجيه عبر الحدود. لا يحتاج إلى برامج إضافية: أضف نطاق الموقع قبل رابط المورد الأصلي لتمر عبر الشبكة المسرَّعة.']
      },
      {
        title: 'ما نقدمه',
        list: [
          'GitHub: وكيل تنزيل لملفات Release وRaw وأرشيف Archive وGist وREST API والصور الرمزية وصور المستودعات',
          'صور الحاويات: تسريع سحب Docker Hub وGHCR وGCR وQuay',
          'تبعيات npm: تسريع قراءة فقط لبيانات الحزم العامة وملفات tarball',
          'SourceForge: تحليل إعادة توجيه المرايا وإنشاء روابط وأوامر مباشرة سريعة',
          'OpenSheet: تحويل Google Sheets العامة إلى واجهة JSON دون مصادقة'
        ]
      },
      {
        title: 'المبادئ والأمان',
        list: [
          'وكيل عكسي شفاف بالتمرير الكامل: تُمرَّر البيانات في الذاكرة فورياً ولا تُحفظ أكواد أو ملفات تنفيذية لطرف ثالث على القرص',
          'تشفير HTTPS/TLS من الطرف إلى الطرف بين العميل والموقع وبين الموقع والمصادر',
          'دون تعديل أو سجلات تدقيق: لا يُغيَّر محتوى المورد ولا تُحقن سكربتات إعلانية ولا تُسجَّل معاملات الطلبات الخاصة'
        ]
      },
      {
        title: 'التواصل والملاحظات',
        paras: ['إذا واجهت مشكلة في العقد أو الشهادات أو لديك اقتراحات تحسين، تواصل معنا عبر القنوات المذكورة في دليل الموقع.']
      }
    ]
  },
  terms: {
    title: 'شروط الخدمة',
    updated: 'آخر تحديث: ديسمبر 2026',
    sections: [
      {
        title: 'القبول والنطاق',
        paras: ['بوصولك إلى صفحات هذا الموقع أو المحولات أو أي مورد يُمرَّر عبره، فإنك تؤكد أنك قرأت وفهمت ووافقت على شروط الخدمة هذه. إذا لم توافق على أي جزء منها فيُرجى التوقف عن استخدام الخدمة.']
      },
      {
        title: 'الاستخدام المسموح والممارسات المحظورة',
        list: [
          'تُقدَّم الخدمة فقط لتطوير البرمجيات القانوني والبحث الأكاديمي وتوزيع المرايا والبناء الآلي',
          'لا تسحب أو تمرر أو توزع برمجيات خبيثة أو أحصنة طروادة أو برامج فدية أو أدوات اختراق غير مصرح بها',
          'لا تستخدمها لانتهاك الملكية الفكرية أو الأسرار التجارية أو حقوق النشر للغير',
          'لا تشغّل فحوصات إساءة أو هجمات CC أو استهلاك الموارد ضد هذا الموقع أو GitHub وDocker Hub وSourceForge وغيرها من البنى التحتية'
        ]
      },
      {
        title: 'إخلاء المسؤولية والحياد',
        paras: ['بوصفه وكيلاً عكسياً محايداً تقنياً، لا يملك هذا الموقع ولا يتحكم في الملفات المستضافة على GitHub وDocker Hub وSourceForge وغيرها ولا يضمن صحتها أو قانونيتها أو سلامتها. تقع عليك مسؤولية تدقيق أي سكربتات أو ملفات تنفيذية تنزّلها أو تشغّلها، وتتحمل المخاطر المترتبة على ذلك.']
      },
      {
        title: 'التفسير والملاحظات',
        paras: ['للأسئلة حول هذه الشروط أو تقارير الامتثال أو شكاوى حقوق النشر، يُرجى استخدام القنوات المذكورة في دليل الموقع.']
      }
    ]
  },
  privacy: {
    title: 'سياسة الخصوصية',
    updated: 'آخر تحديث: ديسمبر 2026',
    sections: [
      {
        title: 'المعلومات التي نجمعها',
        paras: ['لا يتطلب هذا الموقع حساباً ولا يجمع بيانات حساسة مثل أرقام الهوية أو الهاتف أو كلمات المرور أو جهات الاتصال. تحتفظ الخوادم فقط بالحد الأدنى من سجلات الشبكة التقنية القياسية (IP مجهول، مسار الطلب، User-Agent، حالة الاستجابة، الطابع الزمني)، وتُستخدم فقط لمنع الإساءة وقياس جودة النطاق وتُمسح خلال نافذة زمنية قصيرة.']
      },
      {
        title: 'معالجة البيانات والتخزين المؤقت',
        paras: ['لا تُحفظ على القرص المحلي محتويات المستودعات أو ملفات Release أو بيانات الجداول المارة عبر هذا الموقع. تُمرَّر الطلبات عبر مسار في الذاكرة وتُحرَّر بعد الاكتمال؛ ولا تُوضع الطلبات الخاصة أو الحاملة لبيانات الاعتماد في التخزين المؤقت العام.']
      },
      {
        title: 'خدمات الطرف الثالث',
        paras: ['لا يقدم هذا الموقع دفعاً أو تسجيلاً أو نظام حسابات. عند إعادة توجيهك إلى GitHub أو Docker Hub أو SourceForge أو Google Sheets أو منصات أخرى، تخضع سياسات الخصوصية الخاصة بها لجمع بياناتك ومعالجتها.']
      },
      {
        title: 'الأسئلة والملاحظات',
        paras: ['إذا كانت لديك أسئلة حول هذه السياسة أو طلب يتعلق بالامتثال، يُرجى استخدام القنوات المذكورة في دليل الموقع.']
      }
    ]
  },
  analytics: {
    title: 'إحصاءات الزيارات',
    online: 'العقدة متصلة',
    uptime: 'مدة التشغيل',
    total: 'إجمالي الطلبات',
    bytes: 'حجم البيانات الممرَّرة',
    success: 'ناجح',
    failed: 'فاشل',
    categoryTitle: 'حسب الخدمة',
    statusTitle: 'توزيع رموز الحالة',
    trendTitle: 'الطلبات · آخر 60 دقيقة',
    nodeTitle: 'العقد والمصادر',
    nodes: [
      'إعداد بعقدتين: العقدة الرئيسية على VPS في هونغ كونغ gh.gpt6666.org، وعقدة حافة Cloudflare Worker cf-proxy.gpt6666.org، وتمرران الطلبات بشفافية إلى GitHub وDocker Hub وGHCR وGCR وQuay وSourceForge وGoogle Sheets',
      'تُجمَّع العدادات في الذاكرة يومياً وتُحفظ على العقدة الرئيسية لمدة 90 يوماً، لذا تبقى السجلات بعد إعادة التشغيل بينما تبدأ عدادات العملية الحالية من الصفر'
    ],
    note: 'تُسجَّل فقط إجماليات الطلبات والفئات ورموز الحالة والبايتات الممرَّرة. لا تُحفظ عناوين IP للزوار أو User-Agent أو أسماء المستودعات؛ ويُجلب السجل اليومي من العقدة الرئيسية.',
    dailyTitle: 'الطلبات · آخر 7 / 30 يوماً (العقدة الرئيسية)',
    dailyNote: 'تُجمَّع حسب اليوم التقويمي بتوقيت Asia/Shanghai مع الأعداد والبايتات فقط. عدادات العملية الحالية في الذاكرة؛ ويُحفظ السجل اليومي لمدة 90 يوماً.',
    range7: '7 أيام',
    range30: '30 يوماً',
    dailyTotal: 'الطلبات',
    dailyBytes: 'البيانات',
    dailyError: 'الأخطاء',
    edgeNote: 'تُجمَّع إحصاءات عقدة الحافة عبر Worker isolates بواسطة KV وهي تقريبية؛ تُعاد العدادات بعد بدء بارد للـ isolate، وقد يظهر حجم البيانات أقل قليلاً بسبب المزامنة بين الـ isolates، لذا قد تختلف الأرقام قليلاً عن العقدة الرئيسية.',
    mainNode: 'VPS الرئيسي',
    edgeNode: 'حافة CF',
    mergedTitle: 'مجموع العقد',
    offline: 'غير متصل / غير متاح',
    refresh: 'تحديث',
    empty: 'لا توجد طلبات بعد',
    cats: { github: 'GitHub', registry: 'صور Docker', npm: 'حزم npm', speed: 'اختبارات السرعة', sourceforge: 'SourceForge', sheet: 'Sheets إلى JSON' },
    status: { '2xx': '2xx ناجح', '3xx': '3xx إعادة توجيه', '4xx': '4xx خطأ عميل', '5xx': '5xx خطأ خادم' },
    securityTitle: 'حجبات الأمان',
    securityNote: 'حجبات مجمعة حسب السبب. تُحفظ العدادات فقط — لا عناوين IP أو User-Agent أو روابط هدف. تُعرض الحجبات على عقدة حافة CF وقواعد المنصة في لوحة Cloudflare.',
    security: { hotlink: 'ربط مباشر', rate: 'حد المعدل', busy: 'التزامن', quota: 'حصة البيانات', blocked: 'قائمة حظر IP' }
  },
  notice: { maintenance: 'صيانة', notice: 'إعلان', more: 'اعرف المزيد', close: 'إغلاق الإعلان' },
  apiDocs: {
    title: 'وثائق API العامة',
    subtitle: 'يوفر GH-Proxy مجموعة واجهات عامة للقراءة فقط للسكربتات والروبوتات ولوحات المعلومات. لا تحتاج إلى مصادقة، وتخضع جميع الواجهات لحدود معدل الموقع.',
    baseLabel: 'عنوان الموقع الأساسي',
    copy: 'نسخ',
    copied: 'تم النسخ',
    notesTitle: 'ملاحظات عامة',
    notes: [
      'تعيد جميع الواجهات JSON بترميز UTF-8 أو تدفقات ثنائية وتدعم GET/HEAD عبر المصادر؛ لا تُحفظ عناوين IP للزوار أو User-Agent أو أسماء المستودعات.',
      'تخضع الطلبات لحدود معدل متدرجة وحصة يومية للبيانات الصادرة لكل IP؛ وعند تجاوزها تعيد 429.',
      'معامل repo في تحليل المستودعات بالتنسيق owner/repo؛ ويجب مشاركة Google Sheets بخيار «أي شخص لديه الرابط يمكنه العرض».'
    ],
    paramsLabel: 'المعاملات',
    exampleLabel: 'مثال استدعاء',
    sections: [
      {
        id: 'github', icon: 'github', title: 'تسريع GitHub وتحليله',
        desc: 'أضف العنوان الأساسي قبل أي رابط GitHub للتمرير عبر الوكيل، أو استدعِ واجهات التحليل المنظمة.',
        items: [
          { method: 'GET', path: '/https://github.com/{owner}/{repo}/releases/download/{tag}/{file}', title: 'وكيل Release / Raw / Archive', desc: 'أضف رابط GitHub الكامل كما هو؛ يتم التمرير بشفافية مع دعم استئناف Range.', code: 'curl -L -O "https://gh.gpt6666.org/https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_x64-setup.exe"' },
          { method: 'GET', path: '/api/releases?repo={owner}/{repo}', title: 'تحليل إصدارات المستودع', desc: 'يعيد أحدث إصدار والملفات والأحجام وروابط التنزيل مع تخزين مؤقت قصير في الذاكرة.', params: [['repo', 'مطلوب، التنسيق owner/repo']], code: 'curl "https://gh.gpt6666.org/api/releases?repo=clash-verge-rev/clash-verge-rev"' },
          { method: 'GET', path: '/api/branches?repo={owner}/{repo}', title: 'تحليل فروع المستودع', desc: 'يعيد الفرع الافتراضي وقائمة الفروع لاختيار أرشيف المصدر.', params: [['repo', 'مطلوب، owner/repo']], code: 'curl "https://gh.gpt6666.org/api/branches?repo=clash-verge-rev/clash-verge-rev"' },
          { method: 'GET', path: '/api/readme?repo={owner}/{repo}', title: 'تحليل README', desc: 'يعيد بيانات المستودع والفرع الافتراضي ومحتوى README الأصلي.', params: [['repo', 'مطلوب، owner/repo']], code: 'curl "https://gh.gpt6666.org/api/readme?repo=clash-verge-rev/clash-verge-rev"' }
        ]
      },
      {
        id: 'mirror', icon: 'cube', title: 'واجهات المرايا والتحويل',
        desc: 'نقاط تسريع Docker وnpm وSourceForge وGoogle Sheets.',
        items: [
          { method: 'GET', path: '/v2/{registry}/{repo}/manifests/{ref}', title: 'وكيل سجل Docker', desc: 'اسحب gh.gpt6666.org/{image} مباشرة من عميل Docker أو اضبطه كـ registry-mirrors.', code: 'docker pull gh.gpt6666.org/library/nginx:latest' },
          { method: 'GET', path: '/npm/{package}', title: 'مرآة سجل npm', desc: 'يمرر بيانات الحزمة ويعيد كتابة روابط tarball مع الحفاظ على فحوصات السلامة؛ مسار تثبيت للقراءة فقط.', code: 'npm config set registry https://gh.gpt6666.org/npm/\nnpm install lodash' },
          { method: 'GET', path: '/api/sf?url={sourceforgeUrl}', title: 'تحليل مجلد SourceForge', desc: 'يحلل مجلد المشروع أو خلاصة RSS إلى عناصر بأسماء ومسارات وأحجام وروابط تنزيل.', params: [['url', 'رابط صفحة المشروع أو الملف في SourceForge'], ['project / path', 'اختياري، بديل عن url لتحديد المشروع والمجلد الفرعي']], code: 'curl "https://gh.gpt6666.org/api/sf?url=https://sourceforge.net/projects/sevenzip/"' },
          { method: 'GET', path: '/api/sheets?id={sheetId}&sheet={name}&raw=1', title: 'Google Sheets إلى JSON', desc: 'يحوّل الجدول العام إلى مصفوفة كائنات باستخدام الصف الأول كمفاتيح؛ raw=1 يعيد القيم المعروضة كما هي.', params: [['id', 'مطلوب، معرف مستند Google Sheets'], ['sheet', 'اختياري، اسم الورقة'], ['raw', 'اختياري، 1 للقيم الخام']], code: 'curl "https://gh.gpt6666.org/api/sheets?id=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms&raw=1"' }
        ]
      }
    ]
  },
  ad: { label: 'إعلان', cta: 'اعرف المزيد' },
  status: {"title": "حالة الخدمة", "subtitle": "تعرّف على توفر خادم VPS الرئيسي وعقدة الحافة، وحالة الخدمات الخارجية وأحدث الأحداث.", "refresh": "تحديث", "loading": "جارٍ التحميل…", "updated": "آخر تحديث", "autoNote": "يتم التحديث تلقائيًا كل 30 ثانية", "maintenance": "إشعار صيانة", "loadFail": "تعذّر تحميل الحالة، حاول لاحقًا.", "nodeTitle": "عُقد التسريع", "latency": "زمن الاستجابة", "availability": "نسبة التوفر", "samples": "زمن الاستجابة الأخير", "noData": "لا توجد بيانات بعد", "lastCheck": "آخر فحص", "services": "الخدمات الخارجية", "servicesNote": "يتم فحصها كل 5 دقائق", "events": "الأحداث الأخيرة", "eventsEmpty": "لا توجد أحداث أعطال مسجلة", "eventUp": "تم تعافي العقدة", "eventDown": "العقدة غير متاحة", "backHome": "العودة إلى الرئيسية", "viewAnalytics": "إحصاءات الحركة", "viewDocs": "وثائق API", "overall": {"operational": "جميع الخدمات تعمل بشكل طبيعي", "degraded": "تدهور جزئي في الخدمة", "down": "الخدمة غير متاحة", "unknown": "جارٍ التحقق من الحالة"}, "overallDesc": {"operational": "الخادم الرئيسي والخدمات الخارجية يستجيبون بشكل طبيعي.", "degraded": "بعض العقد أو الخدمات الخارجية تواجه خللًا، وبقية الميزات متاحة.", "down": "الخادم الرئيسي وعقدة الحافة غير متاحين.", "unknown": "بانتظار نتيجة الفحص الأولى."}, "nodeNames": {"main": "VPS الرئيسي", "edge": "حافة CF"}, "svcNames": {"github": "GitHub", "docker": "Docker Hub", "npm": "NPM", "sourceforge": "SourceForge", "sheets": "Google Sheets"}, "nodeState": {"up": "يعمل", "down": "غير متاح", "unknown": "غير معروف"}, "svcState": {"up": "يعمل", "down": "خلل", "unknown": "جارٍ الفحص"}},
  notFound: {"title": "الصفحة غير موجودة", "desc": "الصفحة التي طلبتها غير موجودة، قد يكون الرابط منتهيًا أو غير صحيح.", "home": "العودة إلى الرئيسية", "status": "حالة الخدمة"},
  footer: '© GH-Proxy · بوابة تسريع GitHub',
  footerSource: 'المستودع مفتوح المصدر',
  seo: {
    status: {"title": "حالة الخدمة · GH-Proxy", "description": "توفر خادم GH-Proxy الرئيسي وعقدة CF وحالة الخدمات الخارجية والأحداث الأخيرة، مع تحديث كل 30 ثانية."}, notfound: {"title": "الصفحة غير موجودة · GH-Proxy", "description": "الصفحة المطلوبة غير موجودة أو انتهت صلاحية الرابط."},
    home: { title: 'GH-Proxy · بوابة تسريع GitHub', description: 'الصق مستودعاً لتحليل إصدارات Release والفروع وREADME؛ تمرير ملفات Release وRaw وArchive وGist وGit Clone وREST API مع مرآة Docker Hub.' },
    guide: { title: 'الدليل · GH-Proxy', description: 'أضف الموقع قبل أي رابط GitHub لتسريع التنزيل، مع شرح ملفات Release وRaw وArchive وGist وGit Clone وإعادة كتابة Git العالمية.' },
    faq: { title: 'الأسئلة الشائعة · GH-Proxy', description: 'أسباب ظهور صفحة Releases فارغة، الاستئناف والتنزيل متعدد الخيوط، حد 429، أمان المستودعات الخاصة، سياسة التخزين المؤقت والمصادر المدعومة.' },
    docker: { title: 'مرآة Docker Hub · GH-Proxy', description: 'سجّل الموقع كمرآة لسجل Docker: حرّر daemon.json وأعد تشغيل Docker ليمر docker pull عبر الوكيل تلقائياً.' },
    npm: { title: 'مرآة npm · GH-Proxy', description: 'وجّه npm إلى هذا الموقع لتمرير بيانات الحزم وملفات tarball مع فحوصات سلامة دون تغيير؛ مسار تثبيت عام للقراءة فقط.' },
    sourceforge: { title: 'تسريع تنزيل SourceForge · GH-Proxy', description: 'حلّل إعادة توجيه مرايا SourceForge وأنشئ أوامر مباشرة / Wget / cURL مسرَّعة مع دعم الاستئناف.' },
    opensheet: { title: 'OpenSheet تحويل Sheets إلى JSON · GH-Proxy', description: 'حوّل Google Sheets العامة إلى واجهة JSON دون مصادقة؛ الصق المعرف للمعاينة ونسخ رابط API.' },
    about: { title: 'حول الخدمة · GH-Proxy', description: 'موقع الخدمة وخدمات تسريع GitHub وDocker وSourceForge وSheets إلى JSON والمبادئ والممارسات الأمنية.' },
    terms: { title: 'شروط الخدمة · GH-Proxy', description: 'قبول الشروط، الاستخدام المسموح، الممارسات المحظورة، وإخلاء المسؤولية التقنية المحايدة لخدمة التسريع.' },
    privacy: { title: 'سياسة الخصوصية · GH-Proxy', description: 'نطاق جمع المعلومات ومعالجة البيانات والتخزين المؤقت في الذاكرة وخدمات الطرف الثالث وقنوات التواصل بشأن الخصوصية.' },
    analytics: { title: 'إحصاءات الزيارات · GH-Proxy', description: 'إجماليات الطلبات الفورية، نسب الخدمات، رموز الحالة، اتجاه آخر 60 دقيقة، والسجل اليومي لآخر 30 يوماً.' },
    docs: { title: 'وثائق API العامة · GH-Proxy', description: 'مرجع API العام لـ GH-Proxy: وكيل GitHub وتحليل المستودعات، مرايا Docker / npm، SourceForge، وGoogle Sheets إلى JSON.' }
  }
}
