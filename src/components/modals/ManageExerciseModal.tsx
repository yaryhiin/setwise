import { useState } from "react";
import cn from "classnames";
import { useTranslation } from "react-i18next";

import styles from "../../styles/modules/Modal.module.scss";

import type { AddErrors } from "../../types/errors";
import type { ExerciseCategory, ExerciseDB } from "../../types/exercise";
import type { RunResult } from "../../hooks/useAsyncAction";

type CreateExerciseModalProps = {
  exercise?: ExerciseDB;
  onClose: () => void;
  onAddExercise: (
    name: string,
    category: ExerciseCategory,
  ) => Promise<RunResult>;
};

const ManageExerciseModal = ({
  exercise,
  onClose,
  onAddExercise,
}: CreateExerciseModalProps) => {
  const { t } = useTranslation();

  const [newExerciseName, setNewExerciseName] = useState(exercise?.name || "");
  const [newExerciseCategory, setNewExerciseCategory] =
    useState<ExerciseCategory>(exercise?.category ?? "other");
  const categories: ExerciseCategory[] = [
    "chest",
    "back",
    "traps",
    "shoulders",
    "biceps",
    "triceps",
    "forearms",
    "quads",
    "hamstrings",
    "glutes",
    "calves",
    "core",
    "other",
  ];
  const [errors, setErrors] = useState<AddErrors>({
    name: false,
    category: false,
    duplicate: false,
  });

  async function handleSubmit() {
    const newErrors = { name: false, category: false, duplicate: false };
    if (!newExerciseName.trim()) newErrors.name = true;
    if (!newExerciseCategory.trim()) newErrors.category = true;
    if (Object.values(newErrors).some(Boolean)) {
      setErrors(newErrors);
      return;
    }
    const { success, error } = await onAddExercise(
      newExerciseName,
      newExerciseCategory,
    );
    if (
      typeof error == "object" &&
      error &&
      "code" in error &&
      error.code === "23505"
    ) {
      setErrors({ ...newErrors, duplicate: true });
      return;
    }
    if (success) onClose();
  }

  return (
    <div className="modal">
      <div className="modalContent">
        <div>
          <h2 className="heading">
            {exercise ? t("manageExercise.edit") : t("manageExercise.create")}
          </h2>
          <div className={styles.inputNameContainer}>
            <input
              className={cn(styles.input, errors.name && "error")}
              type="text"
              value={newExerciseName}
              onChange={(e) => setNewExerciseName(e.target.value)}
              placeholder={t("manageExercise.placeHolder")}
            />
            {errors.name && (
              <p className="errorMessage">{t("manageExercise.error.name")}</p>
            )}
            {errors.duplicate && (
              <p className="errorMessage">
                {t("manageExercise.error.duplicate")}
              </p>
            )}
          </div>
          <div className={styles.categoryContainer}>
            <h2 className={styles.label}>{t("manageExercise.category")}</h2>
            <div className={styles.categories}>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={cn(
                    styles.categoryBtn,
                    newExerciseCategory === category && "active",
                    errors.category && "error",
                  )}
                  onClick={() => setNewExerciseCategory(category)}
                >
                  {t(`categories.${category.toLowerCase()}`)}
                </button>
              ))}
            </div>
            {errors.category && (
              <p className="errorMessage">
                {t("manageExercise.error.category")}
              </p>
            )}
          </div>
        </div>
        <div className="buttonContainer">
          <button
            className={cn(styles.addBtn, "button")}
            onClick={handleSubmit}
          >
            {t("common.save")}
          </button>
          <button className="button" onClick={onClose}>
            {t("common.back")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ManageExerciseModal;
