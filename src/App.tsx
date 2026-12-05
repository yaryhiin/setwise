import { useState, useEffect, lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import type { Session, Subscription } from "@supabase/supabase-js";
import { useTranslation } from "react-i18next";

import type {
  PreferredWeightUnit,
  PreferredMeasurementUnit,
  Profile,
  ProfileDB,
} from "./types/profile";

import WelcomeScreen from "./pages/WelcomeScreen";
import Layout from "./components/Layout";
import LoadingScreen from "./components/LoadingScreen";

const Home = lazy(() => import("./pages/Home"));
const ActiveWorkout = lazy(() => import("./pages/ActiveWorkout"));
const History = lazy(() => import("./pages/History"));
const Progress = lazy(() => import("./pages/Progress"));
const SignUp = lazy(() => import("./pages/SignUp"));
const Login = lazy(() => import("./pages/Login"));
const ChangeWorkout = lazy(() => import("./pages/ChangeWorkout"));
const ViewWorkout = lazy(() => import("./pages/ViewWorkout"));
const Exercises = lazy(() => import("./pages/Exercises"));
const Routines = lazy(() => import("./pages/Routines"));
const RoutineBuilder = lazy(() => import("./pages/RoutineBuilder"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const ProfileSetup = lazy(() => import("./pages/ProfileSetup"));
const WeightCheckinModal = lazy(
  () => import("./components/modals/WeightCheckinModal"),
);
const MeasurementsCheckinModal = lazy(
  () => import("./components/modals/MeasurementsCheckinModal"),
);
const WeightHistory = lazy(() => import("./pages/WeightHistory"));
const MeasurementsHistory = lazy(() => import("./pages/MeasurementsHistory"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const OnboardingScreen = lazy(() => import("./pages/OnboardingScreen"));

import { getProfile, createProfile, updateProfile } from "./services/profiles";
import { initializeUser } from "./services/defaults";

import { useWeightCheckinReminder } from "./hooks/useWeightCheckinReminder";
import { useMeasurementsCheckinReminder } from "./hooks/useMeasurementsCheckinReminder";

import { getTodayDateString } from "./utils/utils";

const WEIGHT_CHECKIN_SKIPPED_DATE_KEY = "weightCheckinSkippedDate";
const MEASUREMENTS_CHECKIN_SKIPPED_DATE_KEY = "measurementsCheckinSkippedDate";

function getInitialProfile(): ProfileDB | null {
  const savedProfile = localStorage.getItem("profile");

  if (!savedProfile) return null;

  try {
    return JSON.parse(savedProfile) as ProfileDB;
  } catch {
    localStorage.removeItem("profile");
    return null;
  }
}

function App() {
  const { i18n } = useTranslation();

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileDB | null>(getInitialProfile);

  const [showWeightCheckinModal, setShowWeightCheckinModal] = useState(false);
  const [showMeasurementsCheckinModal, setShowMeasurementsCheckinModal] =
    useState(false);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved;
    return window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem("language");
    if (saved) {
      return saved;
    }
    return "en";
  });

  useEffect(() => {
    i18n.changeLanguage(language);
  }, [language, i18n]);

  useEffect(() => {
    let subscription: Subscription;

    async function loadSession() {
      if (!localStorage.getItem("setwise-auth")) {
        setAuthLoading(false);
        setProfileLoading(false);
      }
      const { supabase } = await import("./supabase");

      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error("Error fetching session:", error);
      }

      setSession(data.session);
      setAuthLoading(false);

      let previoudUserId = data.session?.user.id;

      const {
        data: { subscription: authSubscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        const currentUserId = session?.user.id;

        if (currentUserId !== previoudUserId) {
          setProfileLoading(!!session);
        }

        previoudUserId = currentUserId;
        setSession(session);
        setAuthLoading(false);
      });

      subscription = authSubscription;
    }

    loadSession();

    return () => subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!session) {
      setProfile(null);
      localStorage.removeItem("profile");
      localStorage.removeItem(WEIGHT_CHECKIN_SKIPPED_DATE_KEY);
      localStorage.removeItem(MEASUREMENTS_CHECKIN_SKIPPED_DATE_KEY);
      setProfileLoading(false);
      return;
    }

    async function setupProfile() {
      if (!profile) {
        setProfileLoading(true);
      }

      try {
        const profileData = await getProfile();

        if (profileData) {
          setProfile(profileData);
          localStorage.setItem("profile", JSON.stringify(profileData));
        }
      } catch (error) {
        console.error("Error loading profile:", error);
      } finally {
        setProfileLoading(false);
      }
    }

    setupProfile();
  }, [session?.user.id, session, authLoading]);

  useEffect(() => {
    if (!session?.user || !profile) return;

    initializeUser(language);
  }, [session?.user?.id]);

  useWeightCheckinReminder(session, profile, setShowWeightCheckinModal);

  useMeasurementsCheckinReminder(
    session,
    profile,
    setShowMeasurementsCheckinModal,
  );

  useEffect(() => {
    if (!profile) return;
    localStorage.setItem("profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    document.documentElement.setAttribute("theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("language", language);
    localStorage.setItem("language", language);
  }, [language]);

  async function handleCreateProfile(
    name: string,
    preferredWeightUnit: PreferredWeightUnit,
    preferredWorkoutUnit: PreferredWeightUnit,
    preferredMeasurementUnit: PreferredMeasurementUnit,
  ) {
    try {
      const profileData = await createProfile(
        name,
        preferredWeightUnit,
        preferredWorkoutUnit,
        preferredMeasurementUnit,
      );
      await initializeUser(language);
      setProfile(profileData);
    } catch (error) {
      console.error("Error creating profile:", error);
    }
  }

  async function handleUpdateProfile(profile: Profile) {
    const profileData = await updateProfile(profile);
    if (!profileData) return;
    setProfile(profileData);
  }

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  if (authLoading || profileLoading) return <LoadingScreen />;

  return (
    <>
      <Router>
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            <Route path="/oauth/consent" element={<OAuthConsent />}></Route>
            {!session ? (
              <Route
                element={
                  <Layout
                    toggleTheme={toggleTheme}
                    theme={theme}
                    session={false}
                    language={language}
                    setLanguage={setLanguage}
                  />
                }
              >
                <Route path="/" element={<WelcomeScreen />} />
                <Route
                  path="/shared/routines/:id"
                  element={<WelcomeScreen />}
                />

                <Route path="/signup" element={<SignUp />} />

                <Route path="/login" element={<Login />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            ) : !profile ? (
              <Route
                path="/"
                element={
                  <ProfileSetup
                    onCreate={handleCreateProfile}
                    language={language}
                    setLanguage={setLanguage}
                  />
                }
              />
            ) : !profile.onboarding_completed_on ? (
              <Route
                path="/"
                element={
                  <OnboardingScreen profile={profile} setProfile={setProfile} />
                }
              />
            ) : (
              <Route
                element={
                  <Layout
                    session={true}
                    toggleTheme={toggleTheme}
                    theme={theme}
                    language={language}
                    setLanguage={setLanguage}
                  />
                }
              >
                <Route path="/" element={<Home name={profile.name} />} />
                <Route
                  path="/shared/routines/:id"
                  element={<Home name={profile.name} />}
                />
                <Route path="/workout" element={<ActiveWorkout />} />
                <Route
                  path="/workout/routine/:routineId"
                  element={<ActiveWorkout />}
                />

                <Route path="/history" element={<History />} />
                <Route
                  path="/history/:workoutId/edit"
                  element={<ChangeWorkout />}
                />
                <Route path="/history/:workoutId" element={<ViewWorkout />} />

                <Route path="/routines" element={<Routines />} />
                <Route path="/routines/new" element={<RoutineBuilder />} />
                <Route
                  path="/routines/:routineId/edit"
                  element={<RoutineBuilder />}
                />

                <Route
                  path="/exercises"
                  element={
                    <Exercises
                      preferredUnit={profile.preferred_workout_unit ?? "kg"}
                    />
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <ProfilePage
                      toggleTheme={toggleTheme}
                      theme={theme}
                      language={language}
                      setLanguage={setLanguage}
                      profile={profile}
                      handleUpdateProfile={handleUpdateProfile}
                    />
                  }
                />

                <Route
                  path="/progress"
                  element={<Progress profile={profile} />}
                />
                <Route
                  path="/progress/weight"
                  element={
                    <WeightHistory unit={profile.preferred_weight_unit} />
                  }
                />
                <Route
                  path="/progress/measurements"
                  element={
                    <MeasurementsHistory
                      unit={profile?.preferred_measurement_unit ?? "cm"}
                    />
                  }
                />
              </Route>
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Router>
      {showWeightCheckinModal && profile && (
        <WeightCheckinModal
          name={profile.name}
          unit={profile.preferred_weight_unit}
          onSkip={() => {
            localStorage.setItem(
              WEIGHT_CHECKIN_SKIPPED_DATE_KEY,
              getTodayDateString(),
            );
            setShowWeightCheckinModal(false);
          }}
        />
      )}

      {showMeasurementsCheckinModal && profile && (
        <MeasurementsCheckinModal
          name={profile.name}
          unit={profile?.preferred_measurement_unit}
          onSkip={() => {
            localStorage.setItem(
              MEASUREMENTS_CHECKIN_SKIPPED_DATE_KEY,
              getTodayDateString(),
            );
            setShowMeasurementsCheckinModal(false);
          }}
        />
      )}
    </>
  );
}

export default App;
