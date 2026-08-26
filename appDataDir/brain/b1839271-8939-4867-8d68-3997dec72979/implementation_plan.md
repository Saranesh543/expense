# Phase 10A: Reliability + Usability Pass

This phase focuses on making the Expense Tracker robust, fixing existing usability issues, and implementing key requested features without altering the core architecture.

## Proposed Changes

### 1. Theme Implementation
- **Goal**: Implement system, light, and dark modes that apply globally and persist.
- **Implementation**:
  - Update `src/theme/theme.ts` and `ThemeContext.tsx` to properly provide dynamic `colors` to the app.
  - Refactor all UI components (Screens, Components, Modals) to consume `colors` from `useTheme()` instead of importing the static `colors` object.
  - Update `app/preferences.tsx` (Settings) to include a Theme Selector (System, Light, Dark) that calls `setMode`.
  - Fix any hardcoded hex values in styles to use theme tokens.

### 2. Categories Fixes
- **Quick Add (`QuickAddSheet.tsx`)**:
  - Fix category selection: highlight the selected category using dynamic styling.
  - Persist the selected category properly with the expense.
  - Load and combine system and custom categories from `CategoryRepository`.
- **Manage Categories (`manage-categories.tsx` & `CategoryDetailsSheet.tsx`)**:
  - Ensure adding/editing/archiving custom categories works correctly.
  - Ensure existing expenses are not destroyed when a category is edited/archived (already using soft deletes / references).

### 3. Date Picker in Quick Add
- **Implementation**:
  - Keep `@react-native-community/datetimepicker` in `QuickAddSheet.tsx`.
  - Fix the UI presentation so the selected date is clearly displayed.
  - Ensure it defaults to today, allows past dates, and correctly saves the date to the SQLite DB using local timezone boundaries.

### 4. Notifications (Local Only)
- **Goal**: Implement daily scheduled local reminders, gracefully handling Expo Go limitations.
- **Implementation**:
  - Update `app/daily-reminder.tsx` to handle permissions safely (do not crash in Expo Go).
  - Schedule exactly one recurring local notification using `expo-notifications`.
  - Add logic to cancel existing scheduled notifications when disabling or changing the time.

### 5. Home Analytics (Charts)
- **Goal**: Add a category donut chart and a smooth spending line/area chart using real SQLite data.
- **Implementation**:
  - Build custom SVG-based `DonutChart` and `LineChart` components using `react-native-svg` (already in `package.json`) to avoid adding unnecessary dependencies.
  - Update `app/(tabs)/index.tsx` to aggregate category spending and daily spending trends.
  - Display the charts below the main spending information, ensuring they follow the glassmorphism and premium design language.

### 6. Export Functionality
- **Goal**: Make CSV export genuinely useful and handle PDF elegantly (or omit if unsupported without dependencies).
- **Implementation**:
  - Update `export-data.tsx` to generate a well-formatted CSV with Date, Time, Amount, Currency, Category, and Note.
  - Use `expo-sharing` for native Android sharing.
  - Add simple HTML-to-PDF export using `expo-print` (which is already in `package.json`!) to fulfill the PDF requirement without bloating the app.

### 7. Settings Audit
- **Implementation**:
  - Review `app/(tabs)/settings.tsx`.
  - Ensure all controls (Appearance, Reminder, Manage Categories, Export, etc.) navigate correctly.
  - Remove or disable any "dead" buttons that have no underlying implementation.

### 8. Fix Runtime Warnings
- **Implementation**:
  - Identify and fix React Native Web compatibility issues (e.g., `collapsable`, `transformOrigin`).
  - Ensure console errors are resolved.

## Verification Plan

### Automated Tests
- Run `npx tsc --noEmit` to ensure type safety after switching `colors` to a hook.
- Run `npx jest` to ensure no logic regressions in tests.

### Manual Verification on Android
- **THEME**: Toggle System/Light/Dark in settings, verify UI updates immediately and persists on reload.
- **CATEGORY**: Open Quick Add, select custom category, save, verify it appears in Home. Create/Edit/Archive in Settings.
- **DATE**: Change date in Quick Add, verify it's saved with the chosen date.
- **NOTIFICATIONS**: Enable reminder, pick time, ensure no crashes.
- **HOME**: Verify Donut and Line charts render correctly with actual DB data.
- **EXPORT**: Export CSV and PDF, verify contents and native share sheet.
- **SETTINGS**: Click every button in settings.

## User Review Required
> [!IMPORTANT]
> To implement global theming, I will need to refactor almost all UI components to use `const { colors } = useTheme();` instead of the static import. This touches many files. I will proceed with this if you approve.
> For the PDF export, I will use `expo-print` (already in package.json) to generate a PDF from HTML. This avoids new dependencies.