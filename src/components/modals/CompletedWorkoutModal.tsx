import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { useTranslation } from "react-i18next";
import { LoaderCircle } from "lucide-react";

import styles from "../../styles/modules/CompletedWorkoutModal.module.scss";

import type { PreferredWeightUnit } from "../../types/profile";
import type { PreviousExerciseRow, Workout } from "../../types/workout";

import { calculatePassedSeconds, formatDuration } from "../../utils/utils";
import { hasExerciseImproved } from "../../utils/setsComparison";
import { getPersistedJSON } from "../../utils/storage";

type ActionState =
  | { phase: "idle" }
  | { phase: "loading"; type: string }
  | { phase: "success" }
  | { phase: "error" };

type CompletedWorkoutModalProps = {
  state: ActionState;
  workout: Workout;
  previousData: Record<string, PreviousExerciseRow>;
  unit: PreferredWeightUnit;
  onDone: () => void;
  onRetry: () => Promise<void>;
  onClose: () => void;
};

const CompletedWorkoutModal = ({
  state,
  workout,
  previousData,
  unit,
  onDone,
  onRetry,
  onClose,
}: CompletedWorkoutModalProps) => {
  const { t } = useTranslation();

  const passedSeconds = workout.duration_seconds;
  const [result, setResult] = useState<"success" | "error" | null>(() => {
    const savedResult = localStorage.getItem("completedModalResult");
    if (savedResult === "success" || savedResult === "error")
      return savedResult;

    return null;
  });
  const message =
    state.phase === "loading"
      ? t("completedWorkoutModal.save")
      : result === "success"
        ? t("completedWorkoutModal.success")
        : result === "error"
          ? t("completedWorkoutModal.error")
          : "";

  const [totalVolume, setTotalVolume] = useState(0);
  const [setsCompleted, setSetsCompleted] = useState(0);
  const [totalSets, setTotalSets] = useState(0);
  const [totalReps, setTotalReps] = useState(0);
  const [improvement, setImprovement] = useState(
    t("completedWorkoutModal.improvement.generic"),
  );

  useEffect(() => {
    if (result) localStorage.setItem("completedModalResult", result);
  }, [result]);

  useEffect(() => {
    if (state.phase === "idle" || result) return;
    if (state.phase === "success") {
      setResult("success");
      return;
    }
    if (state.phase === "error") setResult("error");
  }, [state]);

  useEffect(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.65 },
      disableForReducedMotion: true,
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    calculateStats();
    calculateImprovement();
  }, [workout]);

  function calculateImprovement() {
    let exercisesImproved = 0;
    for (let exercise of workout.exercises) {
      const previousExercise = previousData[exercise.exercise_id];
      if (!previousExercise) continue;
      if (
        hasExerciseImproved(previousExercise.workout_sets, exercise.sets, unit)
      ) {
        exercisesImproved++;
      }
    }

    if (exercisesImproved > 0) {
      setImprovement(
        t("completedWorkoutModal.improvement.exercises", {
          count: exercisesImproved,
        }),
      );
    }
  }

  function calculateStats() {
    let volume = 0;
    let setCount = 0;
    let doneSetCount = 0;
    let reps = 0;
    for (let exercise of workout.exercises) {
      const notEmptySets = exercise.sets.filter((set) => set.done);
      setCount += exercise.sets.length;
      if (notEmptySets.length === 0) continue;
      volume += notEmptySets.reduce(
        (total, set) => total + set.weight * set.reps,
        0,
      );
      reps += notEmptySets.reduce((total, set) => total + set.reps, 0);
      doneSetCount += notEmptySets.length;
    }
    setTotalVolume(volume);
    setSetsCompleted(doneSetCount);
    setTotalSets(setCount);
    setTotalReps(reps);
  }

  return (
    <div className="modal">
      <div className="modalContent">
        <h2 className={styles.title}>{t("completedWorkoutModal.title")}</h2>
        <h3 className={styles.workoutName}>{workout.name}</h3>
        <div className={styles.statsContainer}>
          <div className={styles.stat}>
            <h4 className={styles.statTitle}>
              {t("completedWorkoutModal.duration")}
            </h4>
            <p className={styles.statData}>{formatDuration(passedSeconds)}</p>
          </div>
          <div className={styles.stat}>
            <h4 className={styles.statTitle}>
              {t("completedWorkoutModal.volumeLifted")}
            </h4>
            <p className={styles.statData}>
              {totalVolume.toFixed(2)} {unit}
            </p>
          </div>
          <div className={styles.stat}>
            <h4 className={styles.statTitle}>
              {t("completedWorkoutModal.setsCompleted")}
            </h4>
            <p className={styles.statData}>
              {setsCompleted} / {totalSets}{" "}
              {totalSets === setsCompleted && "✅"}
            </p>
          </div>
          <div className={styles.stat}>
            <h4 className={styles.statTitle}>
              {t("completedWorkoutModal.totalReps")}
            </h4>
            <p className={styles.statData}>{totalReps}</p>
          </div>
        </div>
        <div className={styles.stat}>
          <p className={styles.improvMessage}>{improvement}</p>
        </div>
        <p className={styles.infoMessage}>{message}</p>

        {state.phase === "loading" || result === "success" ? (
          <button
            className={styles.doneBtn}
            disabled={state.phase === "loading"}
            onClick={onDone}
          >
            {state.phase === "loading" ? (
              <span>
                {t("infoModal.save.title")}{" "}
                <LoaderCircle size={14} className="loading__spinner" />
              </span>
            ) : (
              result === "success" && t("workout.done")
            )}
          </button>
        ) : (
          result === "error" && (
            <div className={styles.buttonContainer}>
              <button className={styles.closeBtn} onClick={onClose}>
                {t("common.close")}
              </button>
              <button
                className={styles.retryBtn}
                onClick={() => {
                  setResult(null);
                  onRetry();
                }}
              >
                {t("common.retry")}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default CompletedWorkoutModal;
