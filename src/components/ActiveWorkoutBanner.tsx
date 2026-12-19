import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import styles from "../styles/modules/ActiveWorkoutBanner.module.scss";

import type { Workout } from "../types/workout";
import { formatTime, calculatePassedSeconds } from "../utils/utils";
import { getPersistedJSON } from "../utils/storage";

const ActiveWorkoutBanner = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const workoutData = getPersistedJSON<Workout | null>("activeWorkout", null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!workoutData?.started_at) return;

    const interval = setInterval(() => {
      const timePassed = calculatePassedSeconds(workoutData.started_at);
      setSeconds(timePassed);
    }, 1000);

    return () => clearInterval(interval);
  }, [workoutData?.started_at]);

  if (!workoutData) return null;

  return (
    <div
      className={styles.bannerContainer}
      onClick={() => navigate(`/workout`)}
    >
      <div className={styles.leftElements}>
        <p> {t("activeWorkoutBanner.title")}</p>
        <h3 className={styles.name}>{workoutData.name}</h3>
        <p className={styles.exercises}>
          {
            workoutData.exercises.filter((ex) =>
              ex.sets.every((set) => set.done),
            ).length
          }{" "}
          {t("onboarding.of")} {workoutData.exercises.length}{" "}
          {t("activeWorkoutBanner.completed")}
        </p>
      </div>
      <div className={styles.rightElements}>
        <p>{formatTime(seconds, "workout")}</p>
        <button
          className={styles.resumeButton}
          onClick={() => navigate(`/workout`)}
        >
          {t("activeWorkoutBanner.resume")} <ArrowRight stroke="#22c55e" />
        </button>
      </div>
    </div>
  );
};

export default ActiveWorkoutBanner;
