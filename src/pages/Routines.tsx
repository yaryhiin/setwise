import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Dot, Share2 } from "lucide-react";

import styles from "../styles/modules/Routines.module.scss";

import type { RoutineDB } from "../types/routine";
import type { SharedRoutineDB } from "../types/shared-routine";
import type { Workout } from "../types/workout";

import ExecuteModal from "../components/modals/ExecuteModal";
import InfoModal from "../components/modals/InfoModal";
import LoadingScreen from "../components/LoadingScreen";

import { getRoutines, deleteRoutine } from "../services/routines";
import { getPersistedJSON } from "../utils/storage";

import { useAsyncAction } from "../hooks/useAsyncAction";
import {
  shareRoutine,
  getSharedRoutines,
  enableSharing,
  disableSharing,
  deleteSharedRoutine,
} from "../services/shared-routines";

import ShareSuccessModal from "../components/modals/ShareSuccessModal";

const ROUTINES_KEY = "routines";
const SHARED_ROUTINES_KEY = "sharedRoutines";

const Routines = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { run, state } = useAsyncAction();

  const [routines, setRoutines] = useState<RoutineDB[] | null>(
    getPersistedJSON(ROUTINES_KEY, null),
  );
  const [sharedRoutines, setSharedRoutines] = useState<
    SharedRoutineDB[] | null
  >(getPersistedJSON(SHARED_ROUTINES_KEY, null));
  const [chosenRoutineId, setChosenRoutineId] = useState("");
  const [showSharedRoutineList, setShowSharedRoutineList] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState("");
  const activeWorkout = getPersistedJSON<Workout | null>("activeWorkout", null);
  const [sharedRoutineId, setSharedRoutineId] = useState("");
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showDeleteSharedRoutineModal, setShowDeleteSharedRoutineModal] =
    useState(false);
  const [showShareConfirmationModal, setShowShareConfirmationModal] =
    useState(false);
  const [showShareSuccessModal, setShowShareSuccessModal] = useState(false);

  useEffect(() => {
    const savedRoutines = localStorage.getItem(ROUTINES_KEY);
    const savedSharedRoutines = localStorage.getItem(SHARED_ROUTINES_KEY);
    if (savedRoutines && savedSharedRoutines) {
      const parsedRoutines = JSON.parse(savedRoutines) as RoutineDB[];
      const parsedSharedRoutines = JSON.parse(
        savedSharedRoutines,
      ) as SharedRoutineDB[];
      if (parsedRoutines.length > 0 && parsedSharedRoutines.length > 0) {
        setLoading(false);
        return;
      }
    }

    loadRoutines();
  }, []);

  async function loadRoutines() {
    setLoading(true);
    try {
      const sharedRoutinesData = await getSharedRoutines();
      if (sharedRoutinesData.length) {
        setSharedRoutines(sharedRoutinesData);
      }
      const routinesData = await getRoutines();
      if (routinesData.length) {
        setRoutines(routinesData);
      }
    } catch (error) {
      console.error("Error fetching routines:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (routines) localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
  }, [routines]);

  useEffect(() => {
    if (sharedRoutines)
      localStorage.setItem(SHARED_ROUTINES_KEY, JSON.stringify(sharedRoutines));
  }, [sharedRoutines]);

  async function handleDeleteRoutine(id: string) {
    const { success } = await run("deleting", async () => {
      await deleteRoutine(id);
    });

    if (success) {
      setShowMessageModal(false);
      setRoutines((prev) =>
        prev ? prev.filter((routine) => routine.id !== id) : null,
      );
      setChosenRoutineId("");
    }
  }

  async function handleShareRoutine(routineId: string) {
    if (routineId === "") {
      return;
    }
    const { success } = await run("saving", async () => {
      const sharedRoutine = await shareRoutine(routineId);
      if (sharedRoutine) {
        setSharedRoutineId(sharedRoutine);
      }
    });

    if (success) {
      setShowShareConfirmationModal(false);
      setShowShareSuccessModal(true);
      localStorage.removeItem(ROUTINES_KEY);
      localStorage.removeItem(SHARED_ROUTINES_KEY);
      loadRoutines();
    }
  }

  async function handleEnableSharing(routineId: string) {
    if (routineId === "") return;

    const { success } = await run("saving", async () => {
      await enableSharing(routineId);
    });

    if (success) {
      setSharedRoutines((prev) =>
        prev
          ? prev.map((routine) =>
              routine.id === routineId
                ? { ...routine, is_active: true }
                : routine,
            )
          : null,
      );
    }
  }

  async function handleDisableSharing(routineId: string) {
    if (routineId === "") return;

    const { success } = await run("saving", async () => {
      await disableSharing(routineId);
    });

    if (success) {
      setSharedRoutines((prev) =>
        prev
          ? prev.map((routine) =>
              routine.id === routineId
                ? { ...routine, is_active: false }
                : routine,
            )
          : null,
      );
    }
  }

  async function handleDeleteSharedRoutine() {
    if (sharedRoutineId === "") return;

    const { success } = await run("deleting", async () => {
      await deleteSharedRoutine(sharedRoutineId);
    });

    if (success) {
      setSharedRoutineId("");
      if (sharedRoutines?.length === 0) setShowSharedRoutineList(false);
      setSharedRoutines((prev) =>
        prev ? prev.filter((routine) => routine.id !== sharedRoutineId) : null,
      );
      setShowDeleteSharedRoutineModal(false);
    }
  }

  async function handleCopyLink(routineId: string) {
    await navigator.clipboard.writeText(
      `https://setwise.yaryhin.com/shared/routines/${routineId}`,
    );

    setCopiedId(routineId);

    setTimeout(() => {
      setCopiedId("");
    }, 1000);
  }

  if (loading) {
    return <LoadingScreen />;
  }
  return (
    <div className={styles.routinesContainer}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t("routine.title2")}</h1>
        {routines && routines.length > 0 ? (
          <p>{t("routine.description")}</p>
        ) : (
          <div className="emptyState">
            <p>{t("routine.emptyState")}</p>
          </div>
        )}
      </div>
      {sharedRoutines && sharedRoutines.length > 0 && (
        <div className={styles.routineSeparators}>
          <button
            className={`${styles.separator} ${!showSharedRoutineList ? styles.chosen : ""}`}
            onClick={() => {
              setShowSharedRoutineList(false);
            }}
          >
            {t("routine.myRoutines")}
          </button>
          <button
            className={`${styles.separator} ${showSharedRoutineList ? styles.chosen : ""}`}
            onClick={() => {
              setShowSharedRoutineList(true);
            }}
          >
            {t("routine.sharedRoutines")}
          </button>
        </div>
      )}
      {!showSharedRoutineList ? (
        <div className={styles.buttonContainer}>
          <button
            className={styles.createRoutineBtn}
            onClick={() => navigate("/routines/new")}
          >
            {t("routine.create")}
          </button>
        </div>
      ) : (
        <p className={styles.sharedDesc}>{t("routine.shared.desc")}</p>
      )}
      {showSharedRoutineList && sharedRoutines && sharedRoutines.length > 0 ? (
        <div className={styles.routinesList}>
          {sharedRoutines.map((routine) => (
            <div
              className={styles.routineElement}
              key={routine.id}
              data-testid="sharedRoutineItem"
            >
              <div className={styles.routineElementTop}>
                <h3>{routine.name}</h3>
                <p>
                  {routine.exercises_count} {t("exercises.title")}
                </p>
                <p>
                  {routine.categories
                    .map((category) =>
                      t(`categories.${category.toLowerCase()}`),
                    )
                    .join(" • ")}
                </p>
                <p
                  className={`${styles.sharingStatus} ${routine.is_active ? styles.enabled : ""}`}
                >
                  <Dot color={routine.is_active ? "#22c55e" : "#94a3b8"} />
                  {t("routine.shared.sharing")}{" "}
                  {routine.is_active
                    ? t("routine.shared.enabled")
                    : t("routine.shared.disabled")}
                </p>
              </div>
              <div className={styles.routineElementButtons}>
                <button
                  className={styles.startRoutineBtn}
                  onClick={() => {
                    if (routine.is_active) {
                      handleCopyLink(routine.id);
                    } else {
                      handleEnableSharing(routine.id);
                    }
                  }}
                >
                  {routine.is_active
                    ? copiedId === routine.id
                      ? t("routine.shared.copied")
                      : t("routine.shared.copy")
                    : t("routine.shared.enable")}
                </button>
                <button
                  className={styles.editRoutineBtn}
                  onClick={() => {
                    if (routine.is_active) {
                      handleDisableSharing(routine.id);
                    } else {
                      handleCopyLink(routine.id);
                    }
                  }}
                >
                  {routine.is_active
                    ? t("routine.shared.disable")
                    : copiedId === routine.id
                      ? t("routine.shared.copied")
                      : t("routine.shared.copy")}
                </button>
                <button
                  className={styles.deleteRoutineBtn}
                  onClick={() => {
                    setShowDeleteSharedRoutineModal(true);
                    setSharedRoutineId(routine.id);
                  }}
                >
                  {t("common.delete")}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.routinesList}>
          {routines?.map((routine) => (
            <div
              key={routine.id}
              data-testid="routineItem"
              className={styles.routineElement}
            >
              <div className={styles.routineElementTop}>
                <h3>{routine.name}</h3>
                <p>
                  {routine.exercises_count} {t("exercises.title")}
                </p>
                <p>
                  {routine.categories
                    .map((category) =>
                      t(`categories.${category.toLowerCase()}`),
                    )
                    .join(" • ")}
                </p>
              </div>
              <div className={styles.routineElementButtons}>
                <button
                  className={styles.startRoutineBtn}
                  onClick={() => navigate(`/workout/routine/${routine.id}`)}
                  disabled={activeWorkout !== null}
                >
                  {t("common.start")}
                </button>
                <button
                  className={styles.editRoutineBtn}
                  onClick={() => navigate(`/routines/${routine.id}/edit`)}
                >
                  {t("common.edit")}
                </button>
                <button
                  className={styles.deleteRoutineBtn}
                  onClick={() => {
                    setShowMessageModal(true);
                    setChosenRoutineId(routine.id);
                  }}
                >
                  {t("common.delete")}
                </button>
                <button
                  className={styles.shareRoutineBtn}
                  onClick={() => {
                    setShowShareConfirmationModal(true);
                    setChosenRoutineId(routine.id);
                  }}
                  aria-label={t("common.share")}
                >
                  <Share2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {showMessageModal && (
        <ExecuteModal
          text={t("modal.delete.routine")}
          btnText={t("common.delete")}
          onClose={() => setShowMessageModal(false)}
          onConfirm={() => {
            handleDeleteRoutine(chosenRoutineId);
          }}
        />
      )}
      {showShareConfirmationModal && (
        <ExecuteModal
          text={t("importRoutine.share.text")}
          btnText={t("importRoutine.share.button")}
          onClose={() => setShowShareConfirmationModal(false)}
          onConfirm={() => {
            handleShareRoutine(chosenRoutineId);
            setShowMessageModal(false);
          }}
        />
      )}
      {showShareSuccessModal && (
        <ShareSuccessModal
          sharedRoutineId={sharedRoutineId}
          onClose={() => setShowShareSuccessModal(false)}
        />
      )}
      {showDeleteSharedRoutineModal && (
        <ExecuteModal
          text={t("modal.delete.sharedRoutine")}
          btnText={t("common.delete")}
          onClose={() => setShowDeleteSharedRoutineModal(false)}
          onConfirm={handleDeleteSharedRoutine}
        />
      )}
      <InfoModal state={state} />
    </div>
  );
};

export default Routines;
