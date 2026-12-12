import { createClient } from "@supabase/supabase-js";

export async function cleanupRoutineSharing(
  email: string,
  password: string,
  account: "owner" | "recipient",
) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables");
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;

  const userId = data.user.id;

  if (account === "recipient") {
    const { error: routineError } = await supabase
      .from("routines")
      .delete()
      .eq("user_id", userId)
      .eq("name", "Import Shared Routine");

    if (routineError) throw routineError;

    const { error: exerciseError } = await supabase
      .from("exercises")
      .delete()
      .eq("user_id", userId)
      .eq("name", "Cable Fly");

    if (exerciseError) throw exerciseError;
  } else {
    const { error: sharedError } = await supabase
      .from("shared_routines")
      .delete()
      .eq("owner_id", userId)
      .eq("name", "Import Shared Routine");

    if (sharedError) throw sharedError;
  }
}
