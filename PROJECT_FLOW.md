# Project flow and code map

This is the current implementation map for the local demo, not a production
deployment diagram.

## Application flow

```mermaid
flowchart TD
  Entry["src/main.jsx<br/>React entry and providers"] --> Router["src/app/router.jsx<br/>routes"]
  Entry --> Store["src/app/store.js"]
  Store --> AuthState["authSlice.js<br/>user and role"]
  Store --> ApiState["apiSlice.js<br/>RTK Query cache"]

  Router --> Login["/ LoginPage.jsx"]
  Router --> Signup["/signup SignupPage.jsx"]
  Router --> UserGuard["ProtectedRoute.jsx<br/>client-side user-role check"]
  UserGuard --> Home["/home<br/>HomeLayout.jsx"]
  Home --> Sidebar["Sidebar.jsx"]
  Home --> Suggest["SuggestionsPanel.jsx"]
  Home --> Page["Route outlet"]

  Page --> Feed["FeedPage.jsx"]
  Feed --> StoryBar["StoryBar / StoryComposer"]
  Feed --> Posts["PostCard.jsx"]
  Page --> Profile["MyProfilePage.jsx"]
  Page --> UserProfile["UserProfilePage.jsx"]
  Profile --> ProfileParts["profile components and hooks"]
  UserProfile --> ProfileParts
  Page --> Chat["ChatPage.jsx"]
  Chat --> ChatParts["chat components and hooks"]

  Router --> StoryRoute["/story/:id/:tot<br/>StoryViewerPage.jsx"]
  Router --> AdminGuard["ProtectedRoute.jsx<br/>client-side admin-role check"]
  AdminGuard --> Admin["/admin/dashboard<br/>AdminDashboardPage.jsx"]

  ProfileParts --> ApiState
  Feed --> ApiState
  StoryBar --> ApiState
  StoryRoute --> ApiState
  Admin --> ApiState

  Login --> ApiState
  Signup --> ApiState
  Admin --> ApiState
  ApiState --> BrowserStore["localStorage<br/>localDataStore.js"]
  ChatParts --> BrowserChat["BroadcastChannel + localStorage"]
  BrowserChat --> BrowserStore
```

## Where things live

- `src/app/` — app router, shared home layout, and Redux store.
- `src/features/<feature>/` — feature pages, components, hooks, and styles for auth, admin, chat, feed, profile, and stories.
- `src/features/api/apiSlice.js` — RTK Query endpoints and cache invalidation backed by browser storage.
- `src/features/auth/authSlice.js` — current username and role; initialized from browser `localStorage`.
- `src/shared/config/appConfig.js` — upload, story, and chat limits read from environment settings.
- `src/shared/services/localDataStore.js` — seeded data and account/profile/post/follow/story/chat persistence in browser `localStorage`.
- `src/features/chat/services/localChatService.js` — same-browser cross-tab chat updates using `BroadcastChannel` and browser storage events.
- `src/shared/` — shared navigation, route protection, styles, and service configuration.
- `src/assets/` — images and other static assets.
- `db.json` — initial demo data imported by the frontend; changes are saved in browser storage.

## Running the frontend demo

Install dependencies and start the frontend:

```powershell
npm install
npm run dev
```

Build a static frontend with `npm run build`; preview it with `npm run preview`.
The app has no application backend. Each browser stores its own users, posts,
follows, stories, and chat messages. Chat updates can be shared between tabs in
the same browser, but data does not sync to other devices or users.

This is a demo-only setup: browser storage and client-side roles are not secure,
and data can be cleared by the user or limited by browser storage capacity.
Never use it for real passwords or sensitive data.

## State and request flow

- Login and signup read/write browser-local records; no server session or token is issued.
- New user IDs use the next integer above the highest existing numeric user ID; old user IDs are left unchanged. A post's `id` matches its owner's user ID. Posts keep a separate unique `recordId` for rendering and update/delete operations, so one user can have multiple posts; existing post IDs are retained as `recordId` when migrated.
- The UI identity is held in the Redux `auth` slice and browser storage.
- Profile, post, follow, and story requests use RTK Query. Components read cached query data; mutations invalidate related cache tags.
- Dialogs, drafts, selected chat contacts, and other transient UI state stay in local React state.
- Chat profiles and message history are read from browser storage; `BroadcastChannel` notifies other tabs on the same browser about message updates.

## Current improvement priorities

The feature-based structure is clearer than the old flat layout. This is a frontend-only demo and is not production-ready; its account and role checks are not security controls.

1. **Use a trusted backend for real accounts:** localStorage data is editable by the user and is not shared across browsers or devices. Never store real passwords or sensitive data here.
2. **Keep demo storage small:** browser storage has a limited quota and can be cleared by the user.
3. **Add focused tests:** `package.json` currently provides build and lint scripts but no test script. Cover auth UI flows, profile mutations, follow counts, story expiration, and chat message actions.
4. **Keep complex workflows focused:** the profile editor, story viewer/composer, and admin deletion flow coordinate several side effects. Keep UI components small, but extract/test workflow logic instead of splitting files only to reduce line counts.
