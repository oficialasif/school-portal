import type { EducationLevel } from "@/generated/prisma/enums";

export type CurriculumStream =
  | "COMMON"
  | "SCIENCE"
  | "BUSINESS"
  | "HUMANITIES"
  | "OPTIONAL";

export interface SubjectPreset {
  code: string;
  name: string;
  nameBn: string;
  stream: CurriculumStream;
  maxMarks: number;
  isOptional: boolean;
}

export interface ClassPreset {
  number: number;
  name: string;
  nameBn: string;
  level: EducationLevel;
  levelLabel: string;
  sortOrder: number;
  defaultSections: string[];
  subjects: SubjectPreset[];
}

export const DEFAULT_SECTION_OPTIONS = ["A", "B", "C", "D"] as const;

export const STREAM_LABELS: Record<CurriculumStream, { en: string; bn: string }> = {
  COMMON: { en: "Compulsory", bn: "আবশ্যিক" },
  SCIENCE: { en: "Science", bn: "বিজ্ঞান" },
  BUSINESS: { en: "Business Studies", bn: "ব্যবসায় শিক্ষা" },
  HUMANITIES: { en: "Humanities", bn: "মানবিক" },
  OPTIONAL: { en: "Optional", bn: "ঐচ্ছিক" },
};

const BENGALI_CLASS_NAMES: Record<number, string> = {
  1: "প্রথম শ্রেণি",
  2: "দ্বিতীয় শ্রেণি",
  3: "তৃতীয় শ্রেণি",
  4: "চতুর্থ শ্রেণি",
  5: "পঞ্চম শ্রেণি",
  6: "ষষ্ঠ শ্রেণি",
  7: "সপ্তম শ্রেণি",
  8: "অষ্টম শ্রেণি",
  9: "নবম শ্রেণি",
  10: "দশম শ্রেণি",
  11: "একাদশ শ্রেণি",
  12: "দ্বাদশ শ্রেণি",
};

interface RawSubject {
  name: string;
  nameBn: string;
  stream?: CurriculumStream;
  maxMarks?: number;
  isOptional?: boolean;
}

function buildSubjects(classNum: number, items: RawSubject[]): SubjectPreset[] {
  return items.map((item, idx) => ({
    code: `${classNum}${String(idx + 1).padStart(2, "0")}`,
    name: item.name,
    nameBn: item.nameBn,
    stream: item.stream ?? "COMMON",
    maxMarks: item.maxMarks ?? 100,
    isOptional: item.isOptional ?? item.stream === "OPTIONAL",
  }));
}

const PRIMARY_EARLY_SUBJECTS: RawSubject[] = [
  { name: "Bangla", nameBn: "বাংলা" },
  { name: "English", nameBn: "ইংরেজি" },
  { name: "Mathematics", nameBn: "গণিত" },
  { name: "Religion & Moral Studies", nameBn: "ধর্ম ও নৈতিক শিক্ষা" },
  { name: "Arts & Crafts", nameBn: "চারু ও কারুকলা" },
  { name: "Physical Education", nameBn: "শারীরিক শিক্ষা" },
];

const PRIMARY_UPPER_SUBJECTS: RawSubject[] = [
  { name: "Bangla", nameBn: "বাংলা" },
  { name: "English", nameBn: "ইংরেজি" },
  { name: "Mathematics", nameBn: "গণিত" },
  { name: "Elementary Science", nameBn: "প্রাথমিক বিজ্ঞান" },
  { name: "Bangladesh & Global Studies", nameBn: "বাংলাদেশ ও বিশ্বপরিচয়" },
  { name: "Religion & Moral Studies", nameBn: "ধর্ম ও নৈতিক শিক্ষা" },
  { name: "Arts & Crafts", nameBn: "চারু ও কারুকলা" },
  { name: "Physical Education", nameBn: "শারীরিক শিক্ষা" },
];

const JUNIOR_SECONDARY_SUBJECTS: RawSubject[] = [
  { name: "Bangla", nameBn: "বাংলা" },
  { name: "English", nameBn: "ইংরেজি" },
  { name: "Mathematics", nameBn: "গণিত" },
  { name: "Science", nameBn: "বিজ্ঞান" },
  { name: "Bangladesh & Global Studies", nameBn: "বাংলাদেশ ও বিশ্বপরিচয়" },
  { name: "ICT", nameBn: "তথ্য ও যোগাযোগ প্রযুক্তি" },
  { name: "Religion & Moral Studies", nameBn: "ধর্ম ও নৈতিক শিক্ষা" },
  { name: "Agriculture Studies", nameBn: "কৃষিশিক্ষা", stream: "OPTIONAL", isOptional: true },
  { name: "Home Science", nameBn: "গার্হস্থ্য বিজ্ঞান", stream: "OPTIONAL", isOptional: true },
  { name: "Arts & Crafts", nameBn: "চারু ও কারুকলা" },
  { name: "Work & Life Oriented Education", nameBn: "কর্ম ও জীবনমুখী শিক্ষা" },
  { name: "Physical Education & Health", nameBn: "শারীরিক শিক্ষা ও স্বাস্থ্য" },
];

const SSC_SUBJECTS: RawSubject[] = [
  // Common
  { name: "Bangla", nameBn: "বাংলা", stream: "COMMON" },
  { name: "English", nameBn: "ইংরেজি", stream: "COMMON" },
  { name: "Mathematics", nameBn: "গণিত", stream: "COMMON" },
  { name: "ICT", nameBn: "তথ্য ও যোগাযোগ প্রযুক্তি", stream: "COMMON" },
  { name: "Religion & Moral Studies", nameBn: "ধর্ম ও নৈতিক শিক্ষা", stream: "COMMON" },
  { name: "Physical Education & Sports", nameBn: "শারীরিক শিক্ষা ও ক্রীড়া", stream: "COMMON" },
  { name: "Career Education", nameBn: "ক্যারিয়ার শিক্ষা", stream: "COMMON" },
  // Science
  { name: "Physics", nameBn: "পদার্থবিজ্ঞান", stream: "SCIENCE" },
  { name: "Chemistry", nameBn: "রসায়ন", stream: "SCIENCE" },
  { name: "Biology", nameBn: "জীববিজ্ঞান", stream: "SCIENCE" },
  { name: "Higher Mathematics", nameBn: "উচ্চতর গণিত", stream: "SCIENCE" },
  { name: "Bangladesh & Global Studies", nameBn: "বাংলাদেশ ও বিশ্বপরিচয়", stream: "SCIENCE" },
  // Business Studies
  { name: "Accounting", nameBn: "হিসাববিজ্ঞান", stream: "BUSINESS" },
  { name: "Finance & Banking", nameBn: "ফিন্যান্স ও ব্যাংকিং", stream: "BUSINESS" },
  { name: "Business Entrepreneurship", nameBn: "ব্যবসায় উদ্যোগ", stream: "BUSINESS" },
  // Humanities
  { name: "History of Bangladesh & World Civilization", nameBn: "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা", stream: "HUMANITIES" },
  { name: "Geography & Environment", nameBn: "ভূগোল ও পরিবেশ", stream: "HUMANITIES" },
  { name: "Civics & Citizenship", nameBn: "পৌরনীতি ও নাগরিকতা", stream: "HUMANITIES" },
  { name: "Economics", nameBn: "অর্থনীতি", stream: "HUMANITIES" },
  { name: "General Science", nameBn: "সাধারণ বিজ্ঞান", stream: "HUMANITIES" },
  // Optional
  { name: "Agriculture Studies", nameBn: "কৃষিশিক্ষা", stream: "OPTIONAL", isOptional: true },
  { name: "Home Science", nameBn: "গার্হস্থ্য বিজ্ঞান", stream: "OPTIONAL", isOptional: true },
];

const HSC_SUBJECTS: RawSubject[] = [
  // Common
  { name: "Bangla 1st Paper", nameBn: "বাংলা ১ম পত্র", stream: "COMMON" },
  { name: "Bangla 2nd Paper", nameBn: "বাংলা ২য় পত্র", stream: "COMMON" },
  { name: "English 1st Paper", nameBn: "ইংরেজি ১ম পত্র", stream: "COMMON" },
  { name: "English 2nd Paper", nameBn: "ইংরেজি ২য় পত্র", stream: "COMMON" },
  { name: "ICT", nameBn: "তথ্য ও যোগাযোগ প্রযুক্তি", stream: "COMMON" },
  // Science
  { name: "Physics 1st Paper", nameBn: "পদার্থবিজ্ঞান ১ম পত্র", stream: "SCIENCE" },
  { name: "Physics 2nd Paper", nameBn: "পদার্থবিজ্ঞান ২য় পত্র", stream: "SCIENCE" },
  { name: "Chemistry 1st Paper", nameBn: "রসায়ন ১ম পত্র", stream: "SCIENCE" },
  { name: "Chemistry 2nd Paper", nameBn: "রসায়ন ২য় পত্র", stream: "SCIENCE" },
  { name: "Biology 1st Paper", nameBn: "জীববিজ্ঞান ১ম পত্র", stream: "SCIENCE" },
  { name: "Biology 2nd Paper", nameBn: "জীববিজ্ঞান ২য় পত্র", stream: "SCIENCE" },
  { name: "Higher Mathematics 1st Paper", nameBn: "উচ্চতর গণিত ১ম পত্র", stream: "SCIENCE" },
  { name: "Higher Mathematics 2nd Paper", nameBn: "উচ্চতর গণিত ২য় পত্র", stream: "SCIENCE" },
  // Business Studies
  { name: "Accounting 1st Paper", nameBn: "হিসাববিজ্ঞান ১ম পত্র", stream: "BUSINESS" },
  { name: "Accounting 2nd Paper", nameBn: "হিসাববিজ্ঞান ২য় পত্র", stream: "BUSINESS" },
  { name: "Business Organization & Management 1st Paper", nameBn: "ব্যবসায় সংগঠন ও ব্যবস্থাপনা ১ম পত্র", stream: "BUSINESS" },
  { name: "Business Organization & Management 2nd Paper", nameBn: "ব্যবসায় সংগঠন ও ব্যবস্থাপনা ২য় পত্র", stream: "BUSINESS" },
  { name: "Finance, Banking & Insurance 1st Paper", nameBn: "ফিন্যান্স, ব্যাংকিং ও বিমা ১ম পত্র", stream: "BUSINESS" },
  { name: "Finance, Banking & Insurance 2nd Paper", nameBn: "ফিন্যান্স, ব্যাংকিং ও বিমা ২য় পত্র", stream: "BUSINESS" },
  { name: "Production Management & Marketing 1st Paper", nameBn: "উৎপাদন ব্যবস্থাপনা ও বিপণন ১ম পত্র", stream: "BUSINESS" },
  { name: "Production Management & Marketing 2nd Paper", nameBn: "উৎপাদন ব্যবস্থাপনা ও বিপণন ২য় পত্র", stream: "BUSINESS" },
  // Humanities
  { name: "History 1st Paper", nameBn: "ইতিহাস ১ম পত্র", stream: "HUMANITIES" },
  { name: "History 2nd Paper", nameBn: "ইতিহাস ২য় পত্র", stream: "HUMANITIES" },
  { name: "Civics & Good Governance 1st Paper", nameBn: "পৌরনীতি ও সুশাসন ১ম পত্র", stream: "HUMANITIES" },
  { name: "Civics & Good Governance 2nd Paper", nameBn: "পৌরনীতি ও সুশাসন ২য় পত্র", stream: "HUMANITIES" },
  { name: "Economics 1st Paper", nameBn: "অর্থনীতি ১ম পত্র", stream: "HUMANITIES" },
  { name: "Economics 2nd Paper", nameBn: "অর্থনীতি ২য় পত্র", stream: "HUMANITIES" },
  { name: "Geography 1st Paper", nameBn: "ভূগোল ১ম পত্র", stream: "HUMANITIES" },
  { name: "Geography 2nd Paper", nameBn: "ভূগোল ২য় পত্র", stream: "HUMANITIES" },
  { name: "Logic 1st Paper", nameBn: "যুক্তিবিদ্যা ১ম পত্র", stream: "HUMANITIES" },
  { name: "Logic 2nd Paper", nameBn: "যুক্তিবিদ্যা ২য় পত্র", stream: "HUMANITIES" },
  { name: "Sociology 1st Paper", nameBn: "সমাজবিজ্ঞান ১ম পত্র", stream: "HUMANITIES" },
  { name: "Sociology 2nd Paper", nameBn: "সমাজবিজ্ঞান ২য় পত্র", stream: "HUMANITIES" },
  { name: "Social Work 1st Paper", nameBn: "সমাজকর্ম ১ম পত্র", stream: "HUMANITIES" },
  { name: "Social Work 2nd Paper", nameBn: "সমাজকর্ম ২য় পত্র", stream: "HUMANITIES" },
  { name: "Islamic History & Culture 1st Paper", nameBn: "ইসলামের ইতিহাস ও সংস্কৃতি ১ম পত্র", stream: "HUMANITIES" },
  { name: "Islamic History & Culture 2nd Paper", nameBn: "ইসলামের ইতিহাস ও সংস্কৃতি ২য় পত্র", stream: "HUMANITIES" },
  // Optional
  { name: "Statistics 1st Paper", nameBn: "পরিসংখ্যান ১ম পত্র", stream: "OPTIONAL", isOptional: true },
  { name: "Statistics 2nd Paper", nameBn: "পরিসংখ্যান ২য় পত্র", stream: "OPTIONAL", isOptional: true },
  { name: "Agriculture Studies 1st Paper", nameBn: "কৃষিশিক্ষা ১ম পত্র", stream: "OPTIONAL", isOptional: true },
  { name: "Agriculture Studies 2nd Paper", nameBn: "কৃষিশিক্ষা ২য় পত্র", stream: "OPTIONAL", isOptional: true },
];

function getLevelMeta(num: number): { level: EducationLevel; levelLabel: string } {
  if (num <= 5) return { level: "PRIMARY", levelLabel: "Primary" };
  if (num <= 10) return { level: "SECONDARY", levelLabel: "Secondary" };
  return { level: "HIGHER_SECONDARY", levelLabel: "Higher Secondary" };
}

function getRawSubjectsForClass(num: number): RawSubject[] {
  if (num <= 2) return PRIMARY_EARLY_SUBJECTS;
  if (num <= 5) return PRIMARY_UPPER_SUBJECTS;
  if (num <= 8) return JUNIOR_SECONDARY_SUBJECTS;
  if (num <= 10) return SSC_SUBJECTS;
  return HSC_SUBJECTS;
}

export const BANGLADESH_CURRICULUM: ClassPreset[] = Array.from({ length: 12 }, (_, idx) => {
  const num = idx + 1;
  const { level, levelLabel } = getLevelMeta(num);
  return {
    number: num,
    name: `Class ${num}`,
    nameBn: BENGALI_CLASS_NAMES[num],
    level,
    levelLabel,
    sortOrder: num,
    defaultSections: ["A", "B"],
    subjects: buildSubjects(num, getRawSubjectsForClass(num)),
  };
});

export function getClassPresetByNumber(num: number): ClassPreset | undefined {
  return BANGLADESH_CURRICULUM.find((c) => c.number === num);
}

export function getClassPresetByName(name: string): ClassPreset | undefined {
  const normalized = name.trim().toLowerCase();
  const exact = BANGLADESH_CURRICULUM.find((c) => c.name.toLowerCase() === normalized);
  if (exact) return exact;
  const match = normalized.match(/\b(1[0-2]|[1-9])\b/);
  if (!match) return undefined;
  return getClassPresetByNumber(Number(match[1]));
}
