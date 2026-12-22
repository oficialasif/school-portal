export type Locale = "en" | "bn";

export const SITE_METADATA: Record<
  Locale,
  {
    brand: string;
    title: string;
    template: string;
    description: string;
    socialDescription: string;
  }
> = {
  en: {
    brand: "School Portal",
    title: "School Portal — Bangladesh's Best Academic Management",
    template: "%s | School Portal",
    description:
      "A unified multi-school management platform where every institution operates through its own secure, isolated account—featuring a verified directory, online admissions, attendance, examinations, fee management, and guardian access.",
    socialDescription:
      "Search verified institutions, apply online, and manage attendance, exams, fees, and guardian updates in one secure system.",
  },
  bn: {
    brand: "স্কুল পোর্টাল",
    title: "স্কুল পোর্টাল — বাংলাদেশের সেরা একাডেমিক ম্যানেজমেন্ট",
    template: "%s | স্কুল পোর্টাল",
    description:
      "একটি সমন্বিত মাল্টি-স্কুল ম্যানেজমেন্ট প্ল্যাটফর্ম, যেখানে প্রতিটি প্রতিষ্ঠান নিজস্ব নিরাপদ ও আলাদা অ্যাকাউন্টের মাধ্যমে পরিচালিত হয়—উপস্থিতি, পরীক্ষা, ফি ব্যবস্থাপনা এবং অভিভাবক যোগাযোগ সবকিছু এক জায়গায়।",
    socialDescription:
      "যাচাইকৃত প্রতিষ্ঠান খুঁজুন, অনলাইনে আবেদন করুন এবং উপস্থিতি, পরীক্ষা, ফি ও অভিভাবক আপডেট একটি নিরাপদ সিস্টেমে পরিচালনা করুন।",
  },
};
