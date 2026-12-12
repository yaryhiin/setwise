import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";

import type {
  SharedRoutineExercise,
  SharedRoutine,
} from "../../types/shared-routine";
import type { ExerciseDB } from "../../types/exercise";

import styles from "../../styles/modules/ImportSharedRoutineModal.module.scss";

import LoadingScreen from "../LoadingScreen";
import {
  importSharedRoutine,
  previewSharedRoutine,
} from "../../services/shared-routines";
import { getExercises } from "../../services/exercises";
import { useAsyncAction } from "../../hooks/useAsyncAction";
import InfoModal from "./InfoModal";

type ImportSharedRoutineModalProps = {
  onClose: () => void;
  routineId: string;
};

const ImportSharedRoutineModal = ({
  onClose,
  routineId,
}: ImportSharedRoutineModalProps) => {
  const { t } = useTranslation();
  const { run, state } = useAsyncAction();
  const [sharedRoutineData, setSharedRoutineData] =
    useState<SharedRoutine | null>(null);
  const [missingExercsies, setMissingExercises] = useState<
    SharedRoutineExercise[] | null
  >(null);
  const [exercises, setExercises] = useState<ExerciseDB[] | null>(null);
  const [showReplace, setShowReplace] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [errorOccured, setErrorOccured] = useState(false);

  useEffect(() => {
    async function getData() {
      try {
        const exercises = await getExercises();
        setExercises(exercises);
      } catch (error) {
        console.error("Error fetching exercises data:", error);
      }
    }

    getData();
  }, []);
  useEffect(() => {
    if (!routineId) {
      setLoading(false);
      return;
    }

    async function getSharedRoutineData() {
      setLoading(true);
      try {
        const data = await previewSharedRoutine(routineId);
        setSharedRoutineData(data);
        setMissingExercises(data.exercises.filter((e) => !e.id));
      } catch (error) {
        console.error("Error fetching shared routine:", error);
        setErrorOccured(true);
      } finally {
        setLoading(false);
      }
    }

    getSharedRoutineData();
  }, [routineId]);

  async function importRoutine() {
    if (!sharedRoutineData) return;
    setErrors({});
    let newErrors = false;
    for (let i of sharedRoutineData.exercises) {
      if (i.id === null) {
        setErrors((prev) => ({ ...prev, [i.name]: true }));
        newErrors = true;
      }
    }
    if (newErrors) {
      return;
    }
    const { success } = await run("saving", async () => {
      await importSharedRoutine(
        sharedRoutineData.name,
        sharedRoutineData.exercises.filter(
          (exercise) => exercise.id !== "omit",
        ),
      );
    });
    if (success)
      setTimeout(() => {
        onClose();
      }, 1000);
  }

  if (loading) {
    return (
      <div className="modal">
        <div className="modalContent">
          <button
            className={styles.loadingCloseBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={25} />
          </button>
          <LoadingScreen />
        </div>
      </div>
    );
  }
  return (
    <div className="modal">
      <div className="modalContent">
        <h2 className={styles.heading}>
          {errorOccured
            ? t("importRoutine.routineUnavailable.title")
            : t("importRoutine.title")}
        </h2>
        {sharedRoutineData && (
          <div className={styles.routineDetails}>
            <h3>{sharedRoutineData.name}</h3>
            <p>
              {sharedRoutineData.exercises_count} {t("exercises.title")}
            </p>
            <p>
              {sharedRoutineData.categories
                .map((category) => t(`categories.${category.toLowerCase()}`))
                .join(" • ")}
            </p>
          </div>
        )}
        {!errorOccured ? (
          sharedRoutineData &&
          missingExercsies &&
          missingExercsies.length > 0 && (
            <div className={styles.missingExercises}>
              <h4>{t("importRoutine.missingExercises.title")}</h4>
              <p>
                {t("importRoutine.missingExercises.desc", {
                  count: missingExercsies.length,
                })}
              </p>
              <div className={styles.exercisesList}>
                {missingExercsies.map((exercise) => (
                  // Here and so on using name as unique instead of id, cause multiple ids can be null
                  <div
                    className={styles.exerciseElement}
                    key={exercise.name}
                    data-testid="missingExerciseElement"
                  >
                    <div className={styles.exerciseDesc}>
                      <p className={styles.exerciseName}>{exercise.name}</p>
                      <p className={styles.exerciseCategory}>
                        {t(`categories.${exercise.category}`)}
                      </p>
                    </div>
                    <div className={styles.exerciseButtons}>
                      <button
                        className={`${
                          sharedRoutineData?.exercises.some(
                            (ex) =>
                              ex.name === exercise.name && ex.id === "create",
                          )
                            ? styles.chosen
                            : ""
                        }`}
                        onClick={() => {
                          setSharedRoutineData((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  exercises: prev.exercises.map((ex) =>
                                    ex.name === exercise.name
                                      ? { ...ex, id: "create" }
                                      : ex,
                                  ),
                                }
                              : prev,
                          );
                          setShowReplace((prev) => ({
                            ...prev,
                            [exercise.name]: false,
                          }));
                          setErrors((prev) => ({
                            ...prev,
                            [exercise.name]: false,
                          }));
                        }}
                      >
                        {t("importRoutine.create")}
                      </button>
                      {exercises && exercises.length > 0 && (
                        <button
                          className={`${
                            sharedRoutineData?.exercises.some(
                              (ex) =>
                                ex.name === exercise.name &&
                                ex.id !== "create" &&
                                ex.id !== null &&
                                ex.id !== "omit",
                            )
                              ? styles.chosen
                              : ""
                          }`}
                          onClick={() => {
                            setSharedRoutineData((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    exercises: prev.exercises.map((ex) =>
                                      ex.name === exercise.name
                                        ? { ...ex, id: exercises[0].id }
                                        : ex,
                                    ),
                                  }
                                : prev,
                            );
                            setShowReplace((prev) => ({
                              ...prev,
                              [exercise.name]: true,
                            }));
                            setErrors((prev) => ({
                              ...prev,
                              [exercise.name]: false,
                            }));
                          }}
                        >
                          {t("importRoutine.replace")}
                        </button>
                      )}
                      <button
                        className={`${
                          sharedRoutineData?.exercises.some(
                            (ex) =>
                              ex.name === exercise.name && ex.id === "omit",
                          )
                            ? styles.chosen
                            : ""
                        }`}
                        onClick={() => {
                          setSharedRoutineData((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  exercises: prev.exercises.map((ex) =>
                                    ex.name === exercise.name
                                      ? { ...ex, id: "omit" }
                                      : ex,
                                  ),
                                }
                              : prev,
                          );
                          setShowReplace((prev) => ({
                            ...prev,
                            [exercise.name]: false,
                          }));
                          setErrors((prev) => ({
                            ...prev,
                            [exercise.name]: false,
                          }));
                        }}
                      >
                        {t("importRoutine.omit")}
                      </button>
                    </div>
                    {showReplace[exercise.name] &&
                      exercises &&
                      exercises.length > 0 && (
                        <select
                          value={
                            sharedRoutineData.exercises.find(
                              (ex) => ex.name === exercise.name,
                            )?.id ?? ""
                          }
                          onChange={(e) => {
                            setSharedRoutineData((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    exercises: prev.exercises.map((ex) =>
                                      ex.name === exercise.name
                                        ? { ...ex, id: e.target.value }
                                        : ex,
                                    ),
                                  }
                                : prev,
                            );
                          }}
                        >
                          {exercises.map((exercise) => (
                            <option key={exercise.id} value={exercise.id}>
                              {exercise.name}
                            </option>
                          ))}
                        </select>
                      )}
                    {errors[exercise.name] && (
                      <p className="errorMessage">{t("importRoutine.error")}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        ) : (
          <p className={styles.routineUnabailable}>
            {t("importRoutine.routineUnavailable.text")}
          </p>
        )}
        <div className="buttonContainer">
          <button className={styles.cancelBtn} onClick={onClose}>
            {errorOccured ? t("common.close") : t("common.cancel")}
          </button>
          {sharedRoutineData && (
            <button className={styles.importBtn} onClick={importRoutine}>
              {t("importRoutine.import")}
            </button>
          )}
        </div>
      </div>
      {<InfoModal state={state} />}
    </div>
  );
};

export default ImportSharedRoutineModal;
