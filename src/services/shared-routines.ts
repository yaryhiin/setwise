import { supabase } from "../supabase";
import { getCurrentUserId } from "./auth";

import type {
  SharedRoutine,
  SharedRoutineDB,
  SharedRoutineExercise,
} from "../types/shared-routine";

export async function getSharedRoutines(): Promise<SharedRoutineDB[]> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("shared_routines")
    .select("id, name, exercises_count, categories, is_active")
    .order("created_at", { ascending: false })
    .eq("owner_id", userId);

  if (error) {
    console.error("Error fetching shared routines", error);
    return [];
  }

  return data;
}

export async function shareRoutine(routine_id: string): Promise<string> {
  const { data, error } = await supabase.rpc("share_routine", {
    p_routine_id: routine_id,
  });

  if (error) throw error;

  return data;
}

export async function previewSharedRoutine(
  routine_id: string,
): Promise<SharedRoutine> {
  const { data, error } = await supabase.rpc("preview_shared_routine", {
    p_shared_routine_id: routine_id,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function importSharedRoutine(
  name: string,
  exercises: SharedRoutineExercise[],
) {
  const { data, error } = await supabase.rpc("import_shared_routine", {
    p_name: name,
    p_exercises: exercises,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function enableSharing(routineId: string) {
  const userId = await getCurrentUserId();

  const { error } = await supabase
    .from("shared_routines")
    .update({ is_active: true })
    .eq("id", routineId)
    .eq("owner_id", userId);

  if (error) throw error;
}

export async function disableSharing(routineId: string) {
  const userId = await getCurrentUserId();

  const { error } = await supabase
    .from("shared_routines")
    .update({ is_active: false })
    .eq("id", routineId)
    .eq("owner_id", userId);

  if (error) throw error;
}

export async function deleteSharedRoutine(routineId: string) {
  const userId = await getCurrentUserId();

  const { error } = await supabase
    .from("shared_routines")
    .delete()
    .eq("id", routineId)
    .eq("owner_id", userId);

  if (error) throw error;
}
