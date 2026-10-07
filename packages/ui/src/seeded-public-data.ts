export type SeededExpert = {
  code: string;
  slug: string;
  portrait: number;
  profile: {
    display_name: string;
    title: string;
    short_bio: string;
  };
  specialties: {
    id: string;
    label: { fa: string; en: string };
  }[];
  languages: { code: string; level: string }[];
  services: {
    id: string;
    booking_required: boolean;
    price_minor: number;
    currency: string;
    duration_minutes: number;
    specialty_id: string;
    category_id: string;
    kind: string;
    fields: { title: string; summary: string };
  }[];
};

export type SeededEvent = {
  id: string;
  presenter_code: string;
  sponsor_code: null;
  source: string;
  status: string;
  title: string;
  description: string;
  language: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  capacity: number;
  price_minor: string;
  currency: string;
  public: boolean;
  chat_enabled: boolean;
  qna_enabled: boolean;
  raise_hand_enabled: boolean;
  registered: number;
  remaining: number;
};

const specialties = [
  { id: '61000000-0000-4000-8000-000000000001', label: { fa: 'خانواده و روابط', en: 'Family and relationships' } },
  { id: '61000000-0000-4000-8000-000000000002', label: { fa: 'قرآن و تفسیر', en: 'Quran and interpretation' } },
  { id: '61000000-0000-4000-8000-000000000003', label: { fa: 'معنویت و سلامت روان', en: 'Spiritual wellbeing' } },
];

const categories = [
  { id: '62000000-0000-4000-8000-000000000001', label: { fa: 'مشاوره', en: 'Counselling' } },
  { id: '62000000-0000-4000-8000-000000000002', label: { fa: 'آموزش', en: 'Learning' } },
];

const rows = [
  { code: 'VIANEXPERT001', slug: 'mohammad-rezaei', portrait: 1, fa: ['محمد رضایی', 'مشاور خانواده', 'همراهی برای گفت‌وگوی سازنده، مدیریت تعارض و آرامش خانواده.'], en: ['Mohammad Rezaei', 'Family counsellor', 'Practical guidance for constructive dialogue, conflict management and family wellbeing.'], specialty: 0 },
  { code: 'VIANEXPERT002', slug: 'maryam-hosseini', portrait: 2, fa: ['مریم حسینی', 'مشاور سبک زندگی اسلامی', 'پاسخ‌گویی روشن به پرسش‌های زندگی روزمره با نگاهی اخلاقی و دینی.'], en: ['Maryam Hosseini', 'Islamic lifestyle counsellor', 'Clear, thoughtful guidance for everyday questions through an ethical and faith-aware lens.'], specialty: 0 },
  { code: 'VIANEXPERT003', slug: 'ali-mousavi', portrait: 3, fa: ['علی موسوی', 'پژوهشگر قرآن', 'شرح قابل‌فهم مفاهیم قرآنی و پیوند آن‌ها با پرسش‌های انسان امروز.'], en: ['Ali Mousavi', 'Quran researcher', 'Accessible explanations of Quranic concepts and their connection to contemporary questions.'], specialty: 1 },
  { code: 'VIANEXPERT004', slug: 'sara-ahmadi', portrait: 4, fa: ['سارا احمدی', 'مربی رشد و خودشناسی', 'همراهی در مسیر خودشناسی، امید و ساختن عادت‌های پایدار.'], en: ['Sara Ahmadi', 'Growth and reflection mentor', 'Support for self-awareness, hope and building sustainable everyday habits.'], specialty: 2 },
  { code: 'VIANEXPERT005', slug: 'yousef-karimi', portrait: 5, fa: ['یوسف کریمی', 'پژوهشگر اخلاق', 'گفت‌وگو درباره انتخاب‌های اخلاقی و مسئولانه در جامعه امروز.'], en: ['Yousef Karimi', 'Ethics researcher', 'Conversations about ethical, responsible choices in contemporary society.'], specialty: 1 },
  { code: 'VIANEXPERT006', slug: 'zeinab-rahmani', portrait: 6, fa: ['زینب رحمانی', 'مشاور معنویت و آرامش', 'همراهی برای بازیابی آرامش، امید و معنا در دوران‌های دشوار.'], en: ['Zeinab Rahmani', 'Spiritual wellbeing counsellor', 'Support for rediscovering calm, hope and meaning through difficult seasons.'], specialty: 2 },
] as const;

export function seededExperts(locale: string): SeededExpert[] {
  const language = locale === 'fa' ? 'fa' : 'en';
  return rows.map((row, index) => {
    const copy = row[language];
    const specialty = specialties[row.specialty]!;
    const category = categories[index % categories.length]!;
    return {
      code: row.code,
      slug: row.slug,
      portrait: row.portrait,
      profile: { display_name: copy[0], title: copy[1], short_bio: copy[2] },
      specialties: [specialty],
      languages: [{ code: language, level: 'NATIVE' }, { code: language === 'fa' ? 'en' : 'fa', level: 'CONVERSATIONAL' }],
      services: [{
        id: `63000000-0000-4000-8000-00000000000${index + 1}`,
        booking_required: true,
        price_minor: language === 'fa' ? 450000 : 3500,
        currency: language === 'fa' ? 'IRT' : 'USD',
        duration_minutes: 45,
        specialty_id: specialty.id,
        category_id: category.id,
        kind: 'CONSULTATION',
        fields: { title: copy[1], summary: copy[2] },
      }],
    };
  });
}

export const seededLanguages = [
  { code: 'fa', native_name: 'فارسی', name_en: 'Persian' },
  { code: 'en', native_name: 'English', name_en: 'English' },
];

export const seededTaxonomy = [
  ...specialties.map((item) => ({ ...item, kind: 'specialty' as const, active: true })),
  ...categories.map((item) => ({ ...item, kind: 'category' as const, active: true })),
];

export function portraitForExpert(code: string) {
  return rows.find((row) => row.code === code)?.portrait ?? null;
}

export function seededEvents(locale: string): SeededEvent[] {
  const fa = locale === 'fa';
  const content = fa
    ? [
        ['خانواده آرام در جهان پرشتاب', 'نشستی کاربردی درباره گفت‌وگو، مدیریت تعارض و آرامش خانواده.'],
        ['فهم قرآن برای زندگی امروز', 'گفت‌وگویی روشن درباره پیوند مفاهیم قرآنی با تجربه انسان معاصر.'],
        ['معنویت، امید و آرامش درونی', 'نشستی برای بازشناسی منابع معنوی امید و راه‌های آرامش پایدار.'],
      ]
    : [
        ['Faith, family and everyday life', 'A practical conversation about healthy family dialogue, relationships and everyday faith.'],
        ['Reading the Quran in a changing world', 'An accessible discussion about Quranic meaning and the questions of contemporary life.'],
        ['Spirituality, hope and inner calm', 'A thoughtful session on spiritual sources of hope and practical paths to lasting calm.'],
      ];
  return content.map(([title, description], index) => {
    const start = new Date(Date.now() + [14, 35, 70][index]! * 86400000 + (fa ? 0 : 7200000));
    const end = new Date(start.getTime() + 90 * 60000);
    return {
      id: `10000000-0000-4000-8000-00000000000${fa ? index + 1 : index + 4}`,
      presenter_code: `VIANEXPERT00${index + 1}`,
      sponsor_code: null,
      source: 'EXPERT',
      status: 'PUBLISHED',
      title: title!,
      description: description!,
      language: fa ? 'fa' : 'en',
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      timezone: fa ? 'Asia/Tehran' : 'UTC',
      capacity: 250,
      price_minor: '0',
      currency: 'USD',
      public: true,
      chat_enabled: true,
      qna_enabled: true,
      raise_hand_enabled: true,
      registered: 0,
      remaining: 250,
    };
  });
}
