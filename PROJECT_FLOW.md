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

  ApiState --> Rest["REST API<br/>server.js:3001"]
  Login --> ApiState
  Signup --> ApiState
  Admin --> Rest
  Chat --> Rest
  ChatParts --> Socket["WebSocket /chat"]
  Socket --> Server["server.js"]
  Rest --> Data["db.json"]
  Server --> Messages["chat-messages.json"]
```

## Where things live

- `src/app/` — app router, shared home layout, and Redux store.
- `src/features/<feature>/` — feature pages, components, hooks, and styles for auth, admin, chat, feed, profile, and stories.
- `src/features/api/apiSlice.js` — RTK Query endpoints, auth requests, and cache invalidation for profiles, posts, follows, and stories.
- `src/features/auth/authSlice.js` — current username and role; initialized from browser `localStorage`.
- `src/shared/config/appConfig.js` — browser API URL and upload/story/chat limits read from environment settings.
- `src/shared/services/httpClient.js` — shared Axios client for remaining direct REST requests.
- `src/shared/` — shared navigation, route protection, styles, and service configuration.
- `src/assets/` — images and other static assets.
- `server.js` — local REST API and chat WebSocket server.
- `db.json` — JSON-backed REST data; `chat-messages.json` — persisted chat history.

## Running the local demo

Copy `.env.example` to `.env`, then start the backend and frontend in separate
terminals:

```powershell
Copy-Item .env.example .env
npm run server
npm run dev
```

`.env` is ignored by Git; `.env.example` is the shareable template. Backend,
Vite, preview, CORS, database paths, API URL, media upload limits, story timing,
and chat limits are listed there. `VITE_API_URL` uses `HOST` and `PORT` by
default; override it if the browser reaches the API at a different address.
`CORS_ORIGINS` is a comma-separated list; update it to match the browser
frontend's origin when the development host or port changes.
Variables prefixed with `VITE_` are sent to the browser, so never put
credentials or secrets in them.

## State and request flow

- Login and signup use `/auth/login` and `/auth/signup`; the server checks credentials, hashes new passwords, and migrates legacy plaintext passwords when the server starts. User API responses omit password fields.
- The UI identity is held in the Redux `auth` slice and browser storage; this demo does not issue a server session or token.
- Profile, post, follow, and story requests use RTK Query. Components read cached query data; mutations invalidate related cache tags.
- Dialogs, drafts, selected chat contacts, and other transient UI state stay in local React state.
- Chat profiles are fetched over REST; live message history and message actions use the WebSocket at `/chat`.
- The API base URL is shared across RTK Query, the chat connection, and the remaining admin/profile requests.

## Current improvement priorities

The feature-based structure is clearer than the old flat layout, and the local demo now has a safer login/signup flow. It is still not production-ready. The main complexity comes from multi-step workflows and duplicated data access, not simply from file length.

1. **Protect the API before deployment:** `/admin/dashboard` and `ProtectedRoute` enforce roles only in the browser. Generic REST write endpoints are not authenticated, and the chat WebSocket accepts a username in its connection URL. Add server-verified sessions and authorization before exposing the app beyond a trusted local demo.
2. **Make remaining multi-record workflows server-owned:** username changes, follow-count updates, and admin user deletion still make several requests from the frontend. A failure midway can leave related records inconsistent.
3. **Keep demo storage small:** data and media are stored in JSON files; this is convenient for a class/demo project, but it does not provide database transactions or scale well.
4. **Add focused tests:** `package.json` currently provides build and lint scripts but no test script. Cover auth, profile mutations, follow counts, story expiration, and chat message actions before further refactoring.
5. **Keep complex workflows focused:** the profile editor, story viewer/composer, and admin deletion flow coordinate several side effects. Keep UI components small, but extract/test workflow logic instead of splitting files only to reduce line counts.
