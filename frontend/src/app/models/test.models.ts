export type Difficulty = 'easy' | 'medium' | 'hard';
export type ErrorType = 'conceptual' | 'factual' | 'incompleto' | 'none';

export interface MultipleChoiceQuestion {
  id: number;
  type: 'multiple_choice';
  difficulty: Difficulty;
  topic: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
}

export interface OpenQuestion {
  id: number;
  type: 'open';
  difficulty: Difficulty;
  topic: string;
  question: string;
  expected_points: string[];
}

export type Question = MultipleChoiceQuestion | OpenQuestion;

export interface GenerateTestResponse {
  test_id: string;
  questions: Question[];
}

export interface UserAnswer {
  question_id: number;
  answer: string;
}

export interface QuestionResult {
  question_id: number;
  is_correct: boolean;
  error_type: ErrorType;
  feedback: string;
  improvement: string;
}

export interface SubmitAnswersResponse {
  score: number;
  results: QuestionResult[];
  weak_topics: string[];
}
