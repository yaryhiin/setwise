import { useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { Eye, Pencil, EllipsisVertical, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "../styles/modules/Home.module.scss";

import type { RoutineDB } from "../types/routine";
import type { WorkoutDB } from "../types/workout";

import { deleteWorkout, getLatestWorkouts } from "../services/workouts";
import { getRoutines } from "../services/routines";

import { formatDate, formatDuration } from "../utils/utils";

import LoadingScreen from "../components/LoadingScreen";
import InfoModal from "../components/modals/InfoModal";
import ChooseRoutineModal from "../components/modals/ChooseRoutineModal";

import { useOutsideClick } from "../hooks/useOutsideClick";
import { useAsyncAction } from "../hooks/useAsyncAction";
import ExecuteModal from "../components/modals/ExecuteModal";

type HomeProps = {
  name: string;
};

const Home = ({ name }: HomeProps) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { run, state } = useAsyncAction();

  const [workouts, setWorkouts] = useState<WorkoutDB[]>([]);
  const [routines, setRoutines] = useState<RoutineDB[]>([]);
  const [loading, setLoading] = useState(true);
  const [chosenWorkoutId, setChosenWorkoutId] = useState("");

  const menuRef = useRef<HTMLDivElement>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [showDeleteWorkoutModal, setShowDeleteWorkoutModal] = useState(false);

  const [showChooseRoutineModal, setShowChooseRoutineModal] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        await loadWorkouts();
        const routinesData = await getRoutines();
        setRoutines(routinesData);
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  useOutsideClick(menuRef, showOptions, () => setShowOptions(false));

  async function loadWorkouts() {
    try {
      const workoutsData = await getLatestWorkouts(4);
      setWorkouts(workoutsData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  }

  async function handleDeleteWorkout() {
    if (!chosenWorkoutId) return;

    const { success } = await run("deleting", async () => {
      await deleteWorkout(chosenWorkoutId);
    });

    if (success) {
      await loadWorkouts();
      setShowDeleteWorkoutModal(false);
      setChosenWorkoutId("");
    }
  }

  if (loading) {
    return <LoadingScreen />;
  }
  return (
    <div className={styles.home}>
      <h1 className={styles.title}>
        {new Date().getHours() < 4
          ? t("home.greeting.night")
          : new Date().getHours() < 12
            ? t("home.greeting.morning")
            : new Date().getHours() < 18
              ? t("home.greeting.afternoon")
              : t("home.greeting.evening")}
        {name && ", "} <br></br>
        <span>{name}</span>
      </h1>
      <button
        className={styles.startBtn}
        onClick={() => {
          if (localStorage.getItem("activeWorkout")) {
            navigate("/workout");
          } else {
            setShowChooseRoutineModal(true);
          }
        }}
      >
        {localStorage.getItem("activeWorkout")
          ? t("home.resume")
          : t("home.start")}
      </button>
      {showChooseRoutineModal && (
        <ChooseRoutineModal
          routines={routines}
          onClose={() => setShowChooseRoutineModal(false)}
        />
      )}
      <div className={styles.history}>
        <h2 className={styles.title}>{t("home.recent")}</h2>
        {workouts.length > 0 ? (
          workouts
            .toSorted(
              (a, b) =>
                new Date(b.finished_at).getTime() -
                new Date(a.finished_at).getTime(),
            )
            .slice(0, 3)
            .map((workout) => (
              <div
                className={styles.historyElement}
                key={workout.id}
                data-testid="workoutItem"
                onClick={() => navigate(`/history/${workout.id}`)}
              >
                <div className={styles.descName}>
                  <p>
                    {workout.name} - {formatDate(workout.started_at)}
                  </p>
                  <div className="exerciseMenuWrapper">
                    {showOptions && chosenWorkoutId === workout.id ? (
                      <div ref={menuRef} className="exerciseMenu">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/history/${workout.id}`);
                            setChosenWorkoutId("");
                            setShowOptions(false);
                          }}
                        >
                          <Eye size={15} />
                          {t("common.view")}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/history/${workout.id}/edit`);
                            setChosenWorkoutId("");
                            setShowOptions(false);
                          }}
                        >
                          <Pencil size={15} />
                          {t("common.edit")}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDeleteWorkoutModal(true);
                            setShowOptions(false);
                          }}
                        >
                          <Trash2 size={15} />
                          {t("common.delete")}
                        </button>
                      </div>
                    ) : (
                      <button
                        className="accessBtn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowOptions(true);
                          setChosenWorkoutId(workout.id);
                        }}
                        aria-label="Workout options"
                      >
                        <EllipsisVertical size={20} />
                      </button>
                    )}
                  </div>
                </div>
                <div className={styles.descWorkout}>
                  <p>
                    {t("history.duration")}
                    {": "}
                    {formatDuration(workout.duration_seconds)}
                  </p>
                </div>
              </div>
            ))
        ) : (
          <div className={styles.emptyText}>
            <h3>{t("home.emptyState.title")}</h3>
            <p>{t("home.emptyState.description")}</p>
          </div>
        )}

        {workouts.length > 3 && (
          <button
            className={styles.viewAllBtn}
            onClick={() => navigate("/history")}
          >
            {t("home.viewAll")}
          </button>
        )}
      </div>
      {showDeleteWorkoutModal && (
        <ExecuteModal
          text={t("modal.delete.workout")}
          btnText={t("common.delete")}
          onClose={() => {
            setChosenWorkoutId("");
            setShowDeleteWorkoutModal(false);
          }}
          onConfirm={handleDeleteWorkout}
        />
      )}
      <InfoModal state={state} />
    </div>
  );
};

export default Home;
