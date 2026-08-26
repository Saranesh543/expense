# Phase 7: Authentication & First-Run Experience

This phase implements a secure, production-ready authentication flow using Supabase Auth in the Expo React Native app. It provides Sign In, Sign Up, secure Session restoration, and proper authenticated routing via Expo Router, adhering strictly to local-first and offline-aware constraints.

## User Review Required

- **Routing Structure:** The plan shifts the authentication boundary into Expo Router's standard file-based routing. `app/_layout.tsx` will evaluate session state and redirect to `(tabs)` or `auth`.
- **Profile Initialization:** Profiles are required by schema constraints to link to `auth.users(id)`. This will be handled on the client side upon successful signup/signin if missing, or we can rely on a database trigger. Given the requirements "Ensure a profile exists... If profile creation is already handled by an existing database mechanism, reuse it. If not, create the profile safely using the authenticated user's own ID," we will insert a row to `public.profiles` upon successful authentication, utilizing `upsert` or catching conflicts.

## Proposed Changes

### Configuration & Dependencies
No new dependencies are required. `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, and `react-native-url-polyfill` are already present in `package.json`.

---

### Contexts

#### [MODIFY] [SessionContext.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/src/contexts/SessionContext.tsx)
- Enhance `SessionProvider` to fully manage `user`, `userId`, `isSignedIn`, and `isLoading`.
- Handle `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, and `USER_UPDATED` events from `supabase.auth.onAuthStateChange`.
- Prevent false signed-out states by keeping `isLoading=true` while the initial session is restored from `AsyncStorage`.
- Ensure offline capabilities: if a session is present locally but network is down, the app should retain the signed-in state.

#### [MODIFY] [SyncContext.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/src/contexts/SyncContext.tsx)
- The current implementation already reacts to `userId` changes by instantiating and subscribing to `SyncEngine`.
- Update `SyncContext.tsx` if needed to explicitly call a `stop()` method on `SyncEngine` upon sign-out to guarantee isolation. (Need to verify if `SyncEngine` has a `stop` method or if we just stop its intervals).

---

### UI & Routing

#### [MODIFY] [app/_layout.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/_layout.tsx)
- Implement authenticated routing using Expo Router's `<Slot />` or redirect logic.
- Instead of returning a placeholder `<View>` for signed-out state, we will return `Stack` and utilize an effect-based `useProtectedRoute()` hook to redirect unauthenticated users to `/auth` and authenticated users to `/(tabs)`.

#### [NEW] [app/auth.tsx](file:///c:/Users/saran/OneDrive/Desktop/expense/app/auth.tsx)
- Implement a single screen handling both Sign In and Sign Up toggles.
- Design: Minimal, calm, and premium using existing `Text`, `Button`, and `TextInput` components from the design system.
- Includes inputs for Email, Password, and Password Confirmation (if in Sign Up mode).
- Handle Supabase `signInWithPassword` and `signUp` API calls.
- Display loading indicators and user-friendly error messages (network errors vs credential errors).
- Create a `public.profiles` record safely after a successful session is established, before finalizing the sign-in flow.

---

### Testing

#### [NEW] [src/__tests__/auth.test.ts](file:///c:/Users/saran/OneDrive/Desktop/expense/src/__tests__/auth.test.ts)
- Write Jest tests to cover the authentication requirements.
- Scenarios include: Initial loading state, Session restoration, Sign in/out, Sign up, Invalid credentials, Network failures, Offline behavior with existing session, Profile initialization, and SyncEngine isolation on user switch.

## Verification Plan

### Automated Tests
- Run `npx tsc --noEmit`
- Run `npx jest src/__tests__/auth.test.ts`
- Ensure Phase 4B/5B tests do not regress (`npx jest`).

### Manual Verification
- A. Open app while signed out -> Verify Auth screen appears.
- B. Enter invalid credentials -> Verify friendly error appears.
- C. Enter valid test credentials -> Verify auth succeeds and transitions to `/(tabs)`.
- E. Refresh/reload app -> Verify session persists.
- F. Sign out -> Verify Auth screen returns and SyncEngine stops.
- G. Sign in again -> Verify user returns to authenticated shell.
- H. Disable network while session persisted -> Verify app doesn't log out.
- I. Verify browser console/Metro -> No blocking errors.
- Ensure 44x44 minimum touch targets and accessibility.
- Perform a git diff security audit (no credentials, no service_role).