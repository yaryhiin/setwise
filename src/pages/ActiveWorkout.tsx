import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import cn from "classnames";
import { useTranslation } from "react-i18next";

import styles from "../styles/modules/ActiveWorkout.module.scss";

import type { Workout, PreviousExerciseRow } from "../types/workout";
import type { ExerciseCategory, ExerciseDB } from "../types/exercise";
import type { PreferredWeightUnit } from "../types/profile";

import ExecuteModal from "../components/modals/ExecuteModal";
import WorkoutForm from "../components/WorkoutForm";
import InfoModal from "../components/modals/InfoModal";
import LoadingScreen from "../components/LoadingScreen";

import { getRoutineDetails } from "../services/routines";
import { createExercise, getExercises } from "../services/exercises";
import { createWorkout, getPreviousExerciseData } from "../services/workouts";
import {
  convertValueToBaseUnit,
  formatTime,
  calculatePassedSeconds,
} from "../utils/utils";
import {
  getPersistedJSON,
  getInitialPreferredUnit,
  setPersistedJSON,
  setPersistedString,
} from "../utils/storage";
import { getProfile } from "../services/profiles";
import { createEmptyWorkout } from "../services/defaults";

import { useAsyncAction } from "../hooks/useAsyncAction";
import CompletedWorkoutModal from "../components/modals/CompletedWorkoutModal";
import { Trash2 } from "lucide-react";

const ACTIVE_WORKOUT_ROUTINE_KEY = "activeWorkoutRoutine";
const ACTIVE_WORKOUT_KEY = "activeWorkout";
const ACTIVE_WORKOUT_SECONDS_KEY = "activeWorkoutSeconds";
const EXERCISES_KEY = "exercises";
const PREFERRED_UNIT_KEY = "preferredUnit";
const ACTIVE_WORKOUT_PREVIOUS_DATA_KEY = "activeWorkoutPreviousData";
const WORKOUT_SELECTED_EXERCISE_KEY = "workoutSelectedExercise";
const WORKOUT_SELECTED_SET_KEY = "workoutSelectedSet";
const WORKOUT_REST_START_KEY = "workoutRestStart";
const WORKOUT_SUPERSET = "workoutSuperset";
const WORKOUT_DONE = "workoutDone";

function getInitialSeconds() {
  const savedSeconds = localStorage.getItem(ACTIVE_WORKOUT_SECONDS_KEY);
  if (!savedSeconds) return 0;

  const parsedSeconds = Number(savedSeconds);
  return Number.isNaN(parsedSeconds) ? 0 : parsedSeconds;
}

const ActiveWorkout = () => {
  const navigate = useNavigate();
  const { routineId } = useParams();
  const { t } = useTranslation();
  const { run, state } = useAsyncAction();

  const [workout, setWorkout] = useState<Workout>(
    getPersistedJSON(ACTIVE_WORKOUT_KEY, createEmptyWorkout),
  );
  const [seconds, setSeconds] = useState(getInitialSeconds);
  const [exercises, setExercises] = useState<ExerciseDB[] | null>(
    getPersistedJSON(EXERCISES_KEY, null),
  );
  const [preferredUnit, setPreferredUnit] = useState<PreferredWeightUnit>(
    getInitialPreferredUnit,
  );
  const [previousData, setPreviousData] = useState<
    Record<string, PreviousExerciseRow>
  >(getPersistedJSON(ACTIVE_WORKOUT_PREVIOUS_DATA_KEY, {}));
  const exerciseIdsKey = workout.exercises
    .map((exercise) => exercise.exercise_id)
    .join(",");
  const [loading, setLoading] = useState(false);
  const [workoutDone, setWorkoutDone] = useState(() => {
    const savedWorkoutDone = localStorage.getItem(WORKOUT_DONE);
    if (savedWorkoutDone) {
      return true;
    } else {
      return false;
    }
  });

  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);

  useEffect(() => {
    const savedExercises = localStorage.getItem(EXERCISES_KEY);
    if (savedExercises) {
      const parsedExercises = JSON.parse(savedExercises) as ExerciseDB[];
      if (parsedExercises && parsedExercises.length > 0) {
        return;
      }
    }

    async function loadExercises() {
      try {
        const exercisesData = await getExercises();
        if (exercisesData.length) {
          setExercises(exercisesData);
        }
      } catch (error) {
        console.error("Error fetching exercises:", error);
      }
    }

    loadExercises();
  }, []);

  useEffect(() => {
    const savedPreferredUnit = localStorage.getItem(PREFERRED_UNIT_KEY);
    if (savedPreferredUnit === "kg" || savedPreferredUnit === "lb") {
      setPreferredUnit(savedPreferredUnit);
      return;
    }
    async function loadProfile() {
      try {
        const data = await getProfile();
        if (data) {
          setPreferredUnit(data.preferred_workout_unit);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      }
    }

    loadProfile();
  }, []);

  useEffect(() => {
    async function loadPreviousData() {
      try {
        const exerciseIds = workout.exercises
          .map((exercise) => exercise.exercise_id)
          .filter(Boolean);
        if (exerciseIds.length === 0) return;

        const data = await getPreviousExerciseData(exerciseIds);
        if (data) {
          setPreviousData(data);
        }
      } catch (error) {
        console.error("Error fetching previous data:", error);
      }
    }

    loadPreviousData();
  }, [exerciseIdsKey]);

  useEffect(() => {
    const savedWorkout = localStorage.getItem(ACTIVE_WORKOUT_KEY);
    if (savedWorkout) {
      return;
    }
    if (routineId) {
      setPersistedString(ACTIVE_WORKOUT_ROUTINE_KEY, routineId);
      async function getDetails() {
        setLoading(true);
        try {
          const routine = await getRoutineDetails(String(routineId));
          if (routine) {
            setWorkout({
              name: routine.name,
              started_at: new Date().toISOString(),
              finished_at: "",
              duration_seconds: seconds,
              exercises: [...routine.routine_exercises]
                .sort((a, b) => a.order_index - b.order_index)
                .map((item) => ({
                  id: item.id,
                  exercise_id: item.exercise_id,
                  exercise_name: item.exercises.name,
                  category: item.exercises.category,
                  order_index: item.order_index,
                  notes: "",
                  min_reps: item.min_reps,
                  max_reps: item.max_reps,
                  ...(item.sets && { requiredSets: item.sets }),
                  sets: item.sets
                    ? Array.from({ length: item.sets }, (_, index) => ({
                        set_number: index + 1,
                        weight: 0,
                        reps: 0,
                        rest_seconds: 0,
                        done: false,
                      }))
                    : [
                        {
                          set_number: 1,
                          weight: 0,
                          reps: 0,
                          rest_seconds: 0,
                          done: false,
                        },
                      ],
                })),
            });
          }
        } catch (error) {
          console.error("Error loading data: ", error);
        } finally {
          setLoading(false);
        }
      }

      getDetails();
    } else {
      setWorkout({
        name: t("workout.custom"),
        started_at: new Date().toISOString(),
        finished_at: "",
        duration_seconds: seconds,
        exercises: [],
      });
    }
  }, [routineId]);

  useEffect(() => {
    if (!workout.started_at || workoutDone) return;

    const interval = setInterval(() => {
      const timePassed = calculatePassedSeconds(workout.started_at);
      setSeconds(timePassed);
    }, 1000);

    return () => clearInterval(interval);
  }, [workout.started_at, workoutDone]);

  useEffect(() => {
    if (!workout) return;
    setPersistedJSON(ACTIVE_WORKOUT_KEY, workout);
  }, [workout]);

  useEffect(() => {
    setPersistedString(ACTIVE_WORKOUT_SECONDS_KEY, String(seconds));
  }, [seconds]);

  useEffect(() => {
    if (!exercises) return;
    setPersistedJSON(EXERCISES_KEY, exercises);
  }, [exercises]);

  useEffect(() => {
    if (preferredUnit === "kg" || preferredUnit === "lb") {
      setPersistedString(PREFERRED_UNIT_KEY, String(preferredUnit));
    }
  }, [preferredUnit]);

  useEffect(() => {
    if (Object.keys(previousData).length === 0) return;

    setPersistedJSON(ACTIVE_WORKOUT_PREVIOUS_DATA_KEY, previousData);
  }, [previousData]);

  async function addExercise(name: string, category: ExerciseCategory) {
    const result = await run("saving", async () => {
      const createdExercise = await createExercise({ name, category });
      setExercises((prev) =>
        prev ? [...prev, createdExercise] : [createdExercise],
      );
    });
    return result;
  }

  async function finishWorkout() {
    setWorkout((prev) => ({ ...prev, duration_seconds: seconds }));
    const formattedWorkoutExercises = workout.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => ({
        ...set,
        weight: convertValueToBaseUnit(
          Number(set.weight),
          preferredUnit ?? "kg",
        ),
      })),
    }));
    let finishedWorkout: Workout;
    const savedWorkout = localStorage.getItem("finishedWorkout");
    if (savedWorkout) {
      finishedWorkout = JSON.parse(savedWorkout);
    } else {
      finishedWorkout = {
        ...workout,
        exercises: formattedWorkoutExercises,
        finished_at: new Date().toISOString(),
        duration_seconds: seconds,
      };
      localStorage.setItem("finishedWorkout", JSON.stringify(finishedWorkout));
    }
    await run("workout", async () => {
      setWorkoutDone(true);
      localStorage.setItem(WORKOUT_DONE, "done");
      setShowFinishModal(false);
      await createWorkout(finishedWorkout);
    });
  }

  function handleDiscard() {
    setShowDiscardModal(false);
    localStorage.removeItem(ACTIVE_WORKOUT_KEY);
    localStorage.removeItem(ACTIVE_WORKOUT_SECONDS_KEY);
    localStorage.removeItem(EXERCISES_KEY);
    localStorage.removeItem(ACTIVE_WORKOUT_PREVIOUS_DATA_KEY);
    localStorage.removeItem(PREFERRED_UNIT_KEY);
    localStorage.removeItem(WORKOUT_SELECTED_EXERCISE_KEY);
    localStorage.removeItem(WORKOUT_SELECTED_SET_KEY);
    localStorage.removeItem(WORKOUT_REST_START_KEY);
    localStorage.removeItem(ACTIVE_WORKOUT_ROUTINE_KEY);
    localStorage.removeItem(WORKOUT_SUPERSET);
    localStorage.removeItem("finishedWorkout");
    navigate("/");
  }

  if (loading) return <LoadingScreen />;

  return (
    <div className={styles.workoutContainer}>
      <div className={styles.header}>
        <div className={styles.titleContainer}>
          <h3 className={styles.title}>{workout.name}</h3>
          <button
            className={styles.discardBtn}
            onClick={() => setShowDiscardModal(true)}
          >
            <Trash2 size={22} strokeWidth={1.75} stroke="#993030" />
          </button>
        </div>
        <div className={styles.controls}>
          <button
            className={cn(styles.backBtn, styles.button)}
            onClick={() => navigate("/")}
          >
            {t("common.back")}
          </button>
          <p className={styles.stopwatch}>{formatTime(seconds, "workout")}</p>
          <button
            className={cn(styles.button, styles.finishBtn)}
            onClick={() => setShowFinishModal(true)}
          >
            {t("common.finish")}
          </button>
        </div>
      </div>
      <WorkoutForm
        workout={workout}
        setWorkout={setWorkout}
        exercises={exercises ?? []}
        previousData={previousData}
        addExercise={addExercise}
        pageType="active"
        preferredUnit={preferredUnit}
      />
      {showDiscardModal && (
        <ExecuteModal
          text={t("modal.back")}
          btnText={t("common.exit")}
          onClose={() => setShowDiscardModal(false)}
          onConfirm={handleDiscard}
        />
      )}
      {showFinishModal && (
        <ExecuteModal
          text={t("modal.finish")}
          btnText={t("common.finish")}
          onConfirm={finishWorkout}
          onClose={() => {
            setShowFinishModal(false);
          }}
        />
      )}

      <div className={styles.buttonContainer}></div>
      {!workoutDone && <InfoModal state={state} />}
      {workoutDone && (
        <CompletedWorkoutModal
          state={state}
          workout={workout}
          previousData={previousData}
          unit={preferredUnit}
          onDone={() => {
            setWorkoutDone(false);
            localStorage.removeItem(WORKOUT_DONE);
            navigate("/");
            localStorage.removeItem(ACTIVE_WORKOUT_KEY);
            localStorage.removeItem(ACTIVE_WORKOUT_SECONDS_KEY);
            localStorage.removeItem(EXERCISES_KEY);
            localStorage.removeItem(ACTIVE_WORKOUT_PREVIOUS_DATA_KEY);
            localStorage.removeItem(PREFERRED_UNIT_KEY);
            localStorage.removeItem(WORKOUT_SELECTED_EXERCISE_KEY);
            localStorage.removeItem(WORKOUT_SELECTED_SET_KEY);
            localStorage.removeItem(WORKOUT_REST_START_KEY);
            localStorage.removeItem(ACTIVE_WORKOUT_ROUTINE_KEY);
            localStorage.removeItem(WORKOUT_SUPERSET);
            localStorage.removeItem("finishedWorkout");
            localStorage.removeItem("completedModalResult");
          }}
          onRetry={() => finishWorkout()}
          onClose={() => {
            localStorage.removeItem(WORKOUT_DONE);
            setWorkoutDone(false);
            localStorage.removeItem("finishedWorkout");
            localStorage.removeItem("completedModalResult");
          }}
        />
      )}
    </div>
  );
};

export default ActiveWorkout;
