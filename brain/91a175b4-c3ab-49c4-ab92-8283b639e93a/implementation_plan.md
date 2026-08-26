# Phase 2 Implementation Plan

This document outlines the approach for implementing Phase 2 of the Expense Tracker application.

## User Review Required

> [!IMPORTANT]
> - **Reminders on Expo Go (iOS):** Expo Go on iOS has strict limitations regarding push notifications. Local notifications typically work, but requesting permissions in Expo Go sometimes fails or acts unexpectedly. Testing this on a real device with a development build or Android is recommended. I will use standard Expo Notifications APIs for maximum compatibility.
> - **Navigation:** I will create a new full-screen route for the Calendar (`app/calendar.tsx`) and link it from the Reports screen. For Recurring Expenses, I will create `app/recurring-expenses.tsx` and link it from the Settings screen.
> - **Database Migrations:** The `schema.ts` file already contains the correct structure for `user_settings` and `recurring_expenses` (up to `LOCAL_SCHEMA_VERSION = 4`). I will build the repository logic on top of this existing schema.

## Open Questions

- Is there a specific place you want the Calendar link to appear in the Reports or Home screen (e.g., a floating action button, a top header button, or a list item)? I plan to add a clean "View Calendar" button inside the Reports screen.

## Proposed Changes

---

### UI & Navigation

#### [NEW] [calendar.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/calendar.tsx)
- Create a full-screen Expo Router route for the Calendar.
- Implement month-navigation (previous/next).
- Build a heatmap using actual expense data aggregated by day.
- Display a list of expenses for the selected date below the calendar grid, reusing existing UI components like `ExpenseRow`.

#### [MODIFY] [reports.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/(tabs)/reports.tsx)
- Add a prominent "View Calendar" action button/card navigating to `/calendar`.

#### [NEW] [recurring-expenses.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/recurring-expenses.tsx)
- Create a screen to list active and inactive recurring expenses.
- Add an intuitive UI to create (weekly/monthly), edit, and delete recurring rules.
- Reuse existing Category chips and styling.

#### [MODIFY] [settings.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/(tabs)/settings.tsx)
- Add a navigation link to "Recurring expenses".

#### [MODIFY] [daily-reminder.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/daily-reminder.tsx)
- Refactor the existing reminder settings screen.
- Add options for repeat schedules: "Every day", "Weekdays", and "Custom days".
- Connect the UI to the updated `notificationService`.

---

### Data & Logic Layer

#### [MODIFY] [notificationService.ts](file:///c:/Users/saran/OneDrive/Desktop/expense/src/lib/notifications/notificationService.ts)
- Update `scheduleDailyReminder` to handle weekly recurring triggers instead of a single daily trigger.
- If "Weekdays" or "Custom days" is selected, schedule multiple notifications utilizing Expo's `weekday` calendar trigger property.
- Ensure all previously scheduled notifications are canceled before scheduling new ones.

#### [NEW] [RecurringExpenseRepository.ts](file:///c:/Users/saran/OneDrive/Desktop/expense/src/lib/repositories/RecurringExpenseRepository.ts)
- Implement CRUD operations for the `recurring_expenses` SQLite table.
- Create a `processDueExpenses` method:
  1. Fetch active recurring expenses where `next_occurrence <= today`.
  2. For each, create a new `LocalExpense` in a transaction.
  3. Calculate the next occurrence date correctly handling month boundaries.
  4. Update the recurring expense's `next_occurrence` to prevent duplicate generation.

#### [NEW] [RecurringExpenseRepository.web.ts](file:///c:/Users/saran/OneDrive/Desktop/expense/src/lib/repositories/RecurringExpenseRepository.web.ts)
- Create a web-compatible fallback using `localStorage` to ensure Web builds do not break, matching the pattern of other repositories.

#### [MODIFY] [index.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/(tabs)/index.tsx)
- Call `processDueExpenses` silently on mount or focus to automatically generate due recurring expenses without user intervention.
- The `MonthlyHero` and `SetBudgetSheet` components are already mostly implemented. I will refine `MonthlyHero` to ensure the layout matches your exact specifications for Budget, Spent, Remaining, and Used %.

## Verification Plan

### Automated Tests
- Run `npx tsc --noEmit` to verify type safety across all new models and components.
- Run `npm test` (Jest) to ensure existing repositories and functions are unaffected.

### Manual Verification
- **Calendar**: Tap different days, cross-month boundaries, verify heatmap colors correlate with total spending.
- **Budget**: Set/edit/remove budget in the sheet and verify the circular ring and text update.
- **Reminders**: Toggle on/off, change repeat settings, verify they persist across restart using AsyncStorage.
- **Recurring Expenses**: Create a template that is due today, go to Home, verify the expense was generated exactly once, and verify the `next_occurrence` updated.
- **Cross-Platform**: Run on Web to ensure DOM/SVG errors are avoided and the app still bundles successfully.
