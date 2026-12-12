import { test, expect } from "@playwright/test";

import { cleanupRoutineSharing } from "./helpers/cleanup";

const emailOwner = process.env.E2E_EMAIL_OWNER;
const passwordOwner = process.env.E2E_PASSWORD_OWNER;

const emailRecipient = process.env.E2E_EMAIL_RECIPIENT;
const passwordRecipient = process.env.E2E_PASSWORD_RECIPIENT;

if (!emailRecipient || !passwordRecipient || !emailOwner || !passwordOwner) {
  throw new Error("Missing E2E test credentials");
}

test.beforeEach(async () => {
  await Promise.all([
    cleanupRoutineSharing(emailOwner, passwordOwner, "owner"),
    cleanupRoutineSharing(emailRecipient, passwordRecipient, "recipient"),
  ]);
});

test.afterEach(async () => {
  await Promise.all([
    cleanupRoutineSharing(emailOwner, passwordOwner, "owner"),
    cleanupRoutineSharing(emailRecipient, passwordRecipient, "recipient"),
  ]);
});

test("routine sharing flow", async ({ browser, baseURL }) => {
  const ownerContext = await browser.newContext({
    baseURL,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const recipientContext = await browser.newContext({
    baseURL,
  });

  const ownerPage = await ownerContext.newPage();
  const recipientPage = await recipientContext.newPage();
  try {
    await ownerPage.goto("/login");

    // Logining in as an owner
    await ownerPage.getByRole("textbox", { name: "Email" }).fill(emailOwner);
    await ownerPage
      .getByRole("textbox", { name: "Password" })
      .fill(passwordOwner);
    await ownerPage.getByRole("button", { name: "Log In" }).click();
    await expect(
      ownerPage.getByText(", Owner", { exact: false }),
    ).toBeVisible();

    // Opening Routines
    await ownerPage.getByRole("button", { name: "Routines" }).click();
    await expect(
      ownerPage.getByRole("heading", { name: "Routines" }),
    ).toBeVisible();

    // Sharing Routine
    const routine = ownerPage.getByTestId("routineItem").filter({
      has: ownerPage.getByRole("heading", {
        name: "Import Shared Routine",
        exact: true,
      }),
    });
    await expect(routine).toBeVisible();
    await routine.getByRole("button", { name: "Share" }).click();
    await ownerPage
      .getByRole("button", { name: "Share routine", exact: true })
      .click();
    await ownerPage.getByRole("button", { name: "Copy link" }).click();
    const sharedLink = await ownerPage.evaluate(() =>
      navigator.clipboard.readText(),
    );
    await expect(ownerPage.getByText("Link copied!")).toBeVisible();
    await ownerPage.getByRole("button", { name: "Close", exact: true }).click();
    await expect(
      ownerPage.getByRole("button", { name: "Shared routines" }),
    ).toBeVisible();
    await ownerPage.getByRole("button", { name: "Shared routines" }).click();
    await expect(
      ownerPage.getByRole("heading", { name: "Import Shared Routine" }),
    ).toBeVisible();
    await expect(ownerPage.getByText("Sharing enabled")).toBeVisible();

    // Logging in as a recipient
    await recipientPage.goto(new URL(sharedLink).pathname);
    await recipientPage
      .getByRole("textbox", { name: "Email" })
      .fill(emailRecipient);
    await recipientPage
      .getByRole("textbox", { name: "Password" })
      .fill(passwordRecipient);
    await recipientPage.getByRole("button", { name: "Log In" }).click();
    await expect(
      recipientPage.getByRole("heading", { name: "Import routine" }),
    ).toBeVisible();
    const missingExercises = recipientPage.getByTestId(
      "missingExerciseElement",
    );
    await expect(missingExercises).toHaveCount(3);
    const exerciseList = ["Cable Fly", "Incline Bench Press", "Push-ups"];
    for (const exercise of exerciseList) {
      await expect(recipientPage.getByText(exercise)).toBeVisible();
    }
    await missingExercises
      .nth(0)
      .getByRole("button", { name: "Create" })
      .click();
    await missingExercises
      .nth(1)
      .getByRole("button", { name: "Replace" })
      .click();
    await missingExercises
      .nth(1)
      .getByRole("combobox")
      .selectOption({ label: "Incline Dumbbell Press" });
    await missingExercises.nth(2).getByRole("button", { name: "Omit" }).click();
    await recipientPage.getByRole("button", { name: "Import routine" }).click();
    await recipientPage.getByRole("button", { name: "Routines" }).click();
    await expect(
      recipientPage.getByText("Import Shared Routine"),
    ).toBeVisible();
    await recipientPage.getByRole("button", { name: "Edit" }).click();
    await expect(recipientPage.getByText("Barbell Bench Press")).toBeVisible();
    await expect(recipientPage.getByText("Cable Fly")).toBeVisible();
    await expect(
      recipientPage.getByText("Incline Dumbbell Press"),
    ).toBeVisible();
    await expect(recipientPage.getByText("3 sets × 10-12 reps")).toBeVisible();
    await expect(recipientPage.getByText("4 sets × 15-20 reps")).toBeVisible();
    await expect(recipientPage.getByText("2 sets × 8-10 reps")).toBeVisible();
  } finally {
    await ownerContext.close();
    await recipientContext.close();
  }
});
