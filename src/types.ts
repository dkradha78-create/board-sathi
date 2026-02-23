export interface User {
  id: number;
  username: string;
  name: string;
  grade: string;
  academic_year: string;
  xp: number;
  last_active: string;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
}

export interface Chapter {
  id: number;
  subject_id: number;
  name: string;
  order_index: number;
  weightage: number;
  syllabus_details?: string;
}

export interface Resource {
  id: number;
  user_id: number;
  chapter_id: number;
  type: 'note' | 'resource' | 'file';
  title: string;
  content?: string;
  file_path?: string;
  created_at: string;
}

export interface Target {
  id: number;
  user_id: number;
  target_date: string;
  description: string;
  is_completed: boolean;
  type: 'daily' | 'calendar';
}

export interface WeeklyProgress {
  id: number;
  user_id: number;
  week_start: string;
  questions_uploaded: number;
  test_score?: number;
  test_completed: boolean;
  quiz_questions_added: number;
  quiz_completed: boolean;
  quiz_score?: number;
}

export interface Question {
  id: number;
  user_id: number;
  subject_id: number;
  subject_name?: string;
  text: string;
  image_url?: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  solution?: string;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'model';
  content: string;
  created_at: string;
}
