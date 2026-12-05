export type SharedRoutine = {
  name: string;
  exercises_count: number;
  categories: string[];
  exercises: SharedRoutineExercise[];
};

export type SharedRoutineExercise = {
  id: string | null;
  name: string;
  category: string;
  sets: number;
  min_reps: number;
  max_reps: number;
};

export type SharedRoutineDB = {
  id: string;
  name: string;
  exercises_count: number;
  categories: string[];
  is_active: boolean;
};
