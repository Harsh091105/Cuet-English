export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'ADMIN';
  targetCollege: string;
  classLevel: string;
  baselinePercent: number;
  targetScore: number;
  targetMaxScore: number;
  dailyStudyMinutes: number;
  streakDays: number;
}

export interface ChapterSummary {
  id: string;
  slug: string;
  orderIndex: number;
  title: string;
  sectionPart: string;
  category: 'GRAMMAR' | 'VOCABULARY' | 'READING_COMPREHENSION';
  isOfficialCoreSyllabus: boolean;
  syllabusTag: string;
  summary: string;
  verifiedPyqCount: number;
  availableYears: number[];
  attemptedCount: number;
  correctCount: number;
  accuracyPercent: number | null;
  completionPercent: number;
  activeMistakes: number;
}

export interface PyqQuestion {
  id: string;
  ntaQuestionId?: string | null;
  qNo?: number | null;
  questionType: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'CUET_LEVEL' | 'ADVANCED';
  questionText: string;
  subStatements?: string[] | null;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption?: 'A' | 'B' | 'C' | 'D' | 'DROPPED';
  acceptedOptions?: string[];
  isDropped?: boolean;
  explanation?: string;
  grammarRuleTested?: string | null;
  hindiHint?: string | null;
  examYear: number;
  shiftName?: string | null;
  sourceType: 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED';
  sourceReference: string;
  isBookmarked?: boolean;
  userStatus?: 'UNATTEMPTED' | 'CORRECT' | 'INCORRECT';
  lastSelectedOption?: string | null;
  chapter?: {
    id: string;
    slug: string;
    title: string;
    category: string;
  };
  rcPassage?: {
    id: string;
    title: string;
    passageText: string;
    passageType: string;
  } | null;
}

export type PaletteStatus =
  | 'NOT_VISITED'
  | 'NOT_ANSWERED'
  | 'ATTEMPTED'
  | 'MARKED_FOR_REVIEW'
  | 'ATTEMPTED_AND_MARKED';

export interface TestAttemptItem {
  id: string;
  orderIndex: number;
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  paletteStatus: PaletteStatus;
  isFlagged: boolean;
  isStarred: boolean;
  timeSpentSeconds: number;
  isCorrect: boolean | null;
  marksAwarded: number | null;
  question: PyqQuestion;
}

export interface TestAttemptDetail {
  id: string;
  title: string;
  mode: string;
  candidateName: string;
  totalQuestions: number;
  durationSeconds: number;
  remainingSeconds: number;
  marksCorrect: number;
  marksIncorrect: number;
  isTimed: boolean;
  status: 'IN_PROGRESS' | 'PAUSED' | 'SUBMITTED';
  currentQuestionIndex: number;
  scoreObtained: number;
  maxPossibleScore: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  startedAt: string;
  submittedAt: string | null;
}
