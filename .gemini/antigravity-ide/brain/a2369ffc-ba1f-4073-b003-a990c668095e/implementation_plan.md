# Phase 9A - Core Expense Flow

This plan outlines the steps to make the core expense experience fully functional on Android, preserving the local-first SQLite architecture and premium UI direction.

## User Review Required
> [!IMPORTANT]
> The app needs a native DatePicker to allow selecting previous dates on Android. We will use `@react-native-community/datetimepicker` for this.
> To build the smooth line/area graph, we need complex path generation. Since `d3-shape` isn't installed and we want to minimize dependencies, I will write a custom Catmull-Rom spline generator in TypeScript to draw the smooth curve using the existing `react-native-svg` dependency. If you prefer to install `d3-shape`, please let me know.

## Proposed Changes

### `package.json`
- **[NEW COMMAND]**: Install `@react-native-community/datetimepicker` via `npx expo install @react-native-community/datetimepicker` to ensure compatibility with Expo.

---

### Home Dashboard (`app/(tabs)/index.tsx`)
- **[MODIFY]** `index.tsx`: 
  - Update `load()` to pass the `todayExpenses` data to `TodaySpendingCard`.
  - Ensure reactive updates are triggered consistently on modal dismissals (Quick Add & Expense Details).

---

### Quick Add Modal (`src/components/ui/QuickAddSheet.tsx`)
- **[MODIFY]** `QuickAddSheet.tsx`:
  - Integrate `@react-native-community/datetimepicker` for native Android date selection instead of the "Today" text pill.
  - Fix inline validation to show properly.
  - Save the selected date correctly to the repository instead of always using `new Date()`.
  - Ensure the form correctly rejects 0 or negative values and empty notes are handled properly.
  - Refactor the component to support an `expenseId` prop so it can be reused for editing existing expenses.

---

### Expense Details & Edit/Delete (`app/modals/expense-details.tsx`)
- **[MODIFY]** `expense-details.tsx`:
  - Fetch real expense data using `ExpenseRepository.getById(id)` based on the route params.
  - Populate Amount, Category, Date, and Note dynamically.
  - Wire up the "Archive Expense" button to call `ExpenseRepository.archive(id)` and route back.
  - Add an "Edit" button that opens `QuickAddSheet.tsx` in "Edit Mode" to allow modifying the amount, category, date, and note. (After editing, the details screen will refresh).
  
---

### Smooth Line / Area Graph (`src/components/ui/TodaySpendingCard.tsx`)
- **[MODIFY]** `TodaySpendingCard.tsx`:
  - Replace the current vertical bar `View` elements with a single `Svg` containing a smooth `Path` (line) and another `Path` (area fill).
  - Write a TypeScript utility function within the file to generate Catmull-Rom or Bezier spline paths from the real expense timestamps/amounts.
  - Connect the real expense data passed down from `index.tsx`.
  - Group expenses into time buckets (e.g. 12AM-6AM, 6AM-12PM, etc.) to map onto the 5 X-axis labels.
  - Implement a native-driver compatible animation (e.g., using `Animated.createAnimatedComponent(Path)` or a masking `Animated.View`) that reveals the graph from left to right or fades it in.

## Verification Plan

### Automated Tests
- Run `npx tsc --noEmit` to ensure type safety.
- Run `npx jest` to ensure no existing tests are broken.

### Manual Verification
- Test all points in the provided Android Checklist manually via the connected Android device.
- Ensure Quick Add accepts data and updates the Home screen.
- Verify the Date Picker displays natively on Android.
- Open an existing expense, verify details, edit it, and verify the updates propagate.
- Archive an expense and verify it is removed from the lists and totals.
- Verify the Line Chart draws accurately and animates without crashing on Android.
