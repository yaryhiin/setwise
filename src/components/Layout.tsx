import { Outlet, useLocation, matchPath, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "react-i18next";

import Header from "./Header";
import NavButtons from "./NavButtons";
import ExecuteModal from "./modals/ExecuteModal";
import ImportSharedRoutineModal from "./modals/ImportSharedRoutineModal";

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
const VIEW_WORKOUT_KEY = "viewWorkout";
const CHANGE_WORKOUT_KEY = "changeWorkout";
const ROUTINES_KEY = "routines";
const SHARED_ROUTINES_KEY = "sharedRoutines";
const ROUTINE_DRAFT_KEY = "routineDraft";

type LayoutProps = {
  toggleTheme: () => void;
  theme: string;
  session: boolean;
  language: string;
  setLanguage: Dispatch<SetStateAction<string>>;
};

export default function Layout({
  toggleTheme,
  theme,
  session,
  language,
  setLanguage,
}: LayoutProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [showModal, setShowModal] = useState(false);
  const [showImportSharedRoutineModal, setShowImportSharedImportModal] =
    useState(false);
  const [sharedRoutineId, setSharedRoutineId] = useState("");

  useEffect(() => {
    const match = matchPath("/shared/routines/:id", location.pathname);
    if (match?.params.id) {
      if (session) {
        setSharedRoutineId(match.params.id);
        setShowImportSharedImportModal(true);
      } else {
        navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      }
    }
  }, [location.pathname]);

  //Cleanup useEffect
  useEffect(() => {
    const activeWorkout = localStorage.getItem(ACTIVE_WORKOUT_KEY);
    if (session) {
      if (activeWorkout && !matchPath("/workout/*", location.pathname)) {
        setShowModal(true);
        return;
      }
      if (!matchPath("/workout/*", location.pathname)) {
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
        localStorage.removeItem(WORKOUT_DONE);
      }
      if (!matchPath("/history/:id/*", location.pathname)) {
        localStorage.removeItem(CHANGE_WORKOUT_KEY);
        localStorage.removeItem(VIEW_WORKOUT_KEY);
        localStorage.removeItem("errorLoading");
      }
      if (!matchPath("/routines/*", location.pathname)) {
        localStorage.removeItem(ROUTINES_KEY);
        localStorage.removeItem(SHARED_ROUTINES_KEY);
      }
      if (
        !(
          location.pathname.startsWith("/routines/") &&
          location.pathname !== "/routines/"
        )
      ) {
        localStorage.removeItem(ROUTINE_DRAFT_KEY);
      }
      if (!matchPath("/exercises", location.pathname)) {
        localStorage.removeItem(EXERCISES_KEY);
      }
    }
  }, [location.pathname]);

  const isActiveWorkout =
    matchPath("/workout", location.pathname) ||
    matchPath("/workout/*", location.pathname) ||
    matchPath("history/:id/edit", location.pathname);

  return (
    <div className="appShell">
      {!isActiveWorkout && (
        <Header
          toggleTheme={toggleTheme}
          theme={theme}
          session={session}
          language={language}
          setLanguage={setLanguage}
        />
      )}
      <main className="container">
        <Outlet />
        {showImportSharedRoutineModal && sharedRoutineId !== "" && (
          <ImportSharedRoutineModal
            onClose={() => {
              setShowImportSharedImportModal(false);
              navigate("/");
            }}
            routineId={sharedRoutineId}
          />
        )}
        {showModal && (
          <ExecuteModal
            text={t("modal.continueWorkout")}
            btnText={t("common.delete")}
            onClose={() => {
              const routineId = localStorage.getItem(
                ACTIVE_WORKOUT_ROUTINE_KEY,
              );
              if (routineId) navigate(`workout/routine/${routineId}`);
              else navigate("workout");
              setShowModal(false);
            }}
            onConfirm={() => {
              setShowModal(false);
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
              localStorage.removeItem(WORKOUT_DONE);
              localStorage.removeItem("finishedWorkout");
              localStorage.removeItem("completedModalResult");
            }}
          />
        )}
      </main>
      {!isActiveWorkout && session && <NavButtons />}
    </div>
  );
}
