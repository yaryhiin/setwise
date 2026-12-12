import { useState } from "react";

export type RunResult =
  | { success: true; error?: never }
  | { success: false; error: unknown };

type ActionState =
  | { phase: "idle" }
  | { phase: "loading"; type: string }
  | { phase: "success" }
  | { phase: "error" };

export function useAsyncAction() {
  const [state, setState] = useState<ActionState>({
    phase: "idle",
  });

  async function run(
    type: string,
    action: () => Promise<void>,
  ): Promise<RunResult> {
    setState({ phase: "loading", type });
    try {
      await action();
      setState({ phase: "success" });
      setTimeout(() => {
        setState({ phase: "idle" });
      }, 1000);
      return { success: true };
    } catch (error) {
      console.error("Error adding exercise:", error);
      setState({ phase: "error" });
      setTimeout(() => {
        setState({ phase: "idle" });
      }, 3000);
      return { success: false, error: error };
    }
  }

  return { run, state };
}
