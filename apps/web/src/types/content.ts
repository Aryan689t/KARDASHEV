export interface ArticlePreview {
  slug: string;
  title: string;
  category: string;
  publishedAt: string;
  excerpt: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
}

export interface ArticlePracticeQuestion {
  prompt: string;
  options: string[];
  answerNote: string;
}

export interface CurrentAffairsArticle extends ArticlePreview {
  sortOrder: number;
  introduction: string;
  sections: ArticleSection[];
  importantFacts?: string[];
  whyItMatters?: string;
  prelimsRelevance?: string[];
  mainsPerspective?: string;
  syllabusTopics?: string[];
  practiceQuestion?: ArticlePracticeQuestion;
}

export interface VideoPreview {
  slug: string;
  title: string;
  category: string;
  duration?: string;
  youtubeVideoId?: string;
  youtubeUrl: string;
}

export interface VideoLecture extends VideoPreview {
  youtubeVideoId?: string;
  publishedAt: string;
  description: string;
  featured?: boolean;
  keyTakeaways?: string[];
}

export interface ResourcePreview {
  slug: string;
  title: string;
  subject: string;
  description: string;
  format: string;
  fileUrl?: string;
}

export interface StudyResource extends ResourcePreview {
  topic: string;
  resourceType: "Notes" | "Study Guide" | "Reference Material";
  uploadedAt: string;
  relevantExams: string[];
  fileSizeLabel?: string;
  highlights?: string[];
}

export interface ExamUpdatePreview {
  slug: string;
  title: string;
  organization: string;
  publishedAt: string;
  deadline?: string;
  officialUrl?: string;
  category?: string;
  summary?: string;
  isExpired?: boolean;
}

export interface ExamImportantDate {
  label: string;
  value: string;
}

export interface ExamUpdate extends ExamUpdatePreview {
  sortOrder: number;
  category: string;
  examName: string;
  summary: string;
  lastUpdatedAt: string;
  details: string[];
  importantDates?: ExamImportantDate[];
  eligibilitySummary?: string;
  applicationUrl?: string;
}

export interface QuizOption {
  id: string;
  label: string;
}

export interface PracticeQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}

export interface PracticeSet {
  slug: string;
  title: string;
  subject: string;
  topic: string;
  difficulty: "Foundation" | "Moderate" | "Prelims-Level";
  description: string;
  questions: PracticeQuestion[];
}
