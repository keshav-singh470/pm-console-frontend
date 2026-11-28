# Ops Console — Frontend

A role-aware frontend for the Project Management API: login, dashboard,
projects, tasks, comments, attachments and user admin — built with React +
Vite, talking to your Django backend over its REST API.

## 1. Install (one time)

You need [Node.js](https://nodejs.org) (v18 or newer) installed on your
laptop. Then, inside this folder:

```bash
npm install
```

## 2. Run it

```bash
npm run dev
```

This starts a local dev server (usually at `http://localhost:5173`). Open
that URL in your browser.

## 3. Connect it to your Django backend

The first time it loads, you'll be on the login screen. There's an "API
base URL" field — put your backend's URL there (no trailing slash, no
`/api`), for example:

```
https://your-app.onrender.com
```

or, if you're running Django locally too:

```
http://127.0.0.1:8000
```

This is saved in the browser and used for every request after that — you
can change it any time from the top bar once logged in.

## 4. Enable CORS on the Django side (required)

By default Django rejects requests coming from a browser on a different
origin. Without this step, login will fail with a CORS error in the
browser console.

```bash
pip install django-cors-headers
```

In `settings.py`:

```python
INSTALLED_APPS = [
    ...,
    'corsheaders',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',   # add at the very top
    'django.middleware.common.CommonMiddleware',
    ...,
]

# For development/demo. Narrow this to your real frontend's origin
# (e.g. CORS_ALLOWED_ORIGINS = ["http://localhost:5173"]) before
# shipping this to real users.
CORS_ALLOW_ALL_ORIGINS = True
```

Commit, push, and redeploy (Render: Manual Deploy → Deploy latest commit).

## 5. Build for production

```bash
npm run build
```

This outputs a static `dist/` folder you can deploy anywhere that serves
static files (Render static site, Netlify, Vercel, S3 + CloudFront, etc.).

## Project structure

```
pm-frontend/
├── index.html              entry HTML page
├── package.json             dependencies + npm scripts
├── vite.config.js           build tool config
├── .env.example              copy to .env to set a default API URL
└── src/
    ├── main.jsx              React entry point
    ├── App.jsx                routes + providers
    ├── index.css              design tokens + all styling (light/dark)
    ├── api/
    │   ├── client.js          axios instance, JWT header + auto-refresh
    │   └── endpoints.js       one function per backend endpoint
    ├── context/
    │   ├── AuthContext.jsx    logged-in user + login()/logout()
    │   └── ToastContext.jsx   toast notifications + error formatting
    ├── components/
    │   ├── Layout.jsx         sidebar + topbar shell
    │   ├── ProtectedRoute.jsx redirects to /login if not authenticated
    │   ├── Modal.jsx           modal + confirm-modal
    │   ├── Pills.jsx           status/priority/role colored badges
    │   ├── Icon.jsx            small inline SVG icon set
    │   └── ActivityTimeline.jsx
    ├── pages/
    │   ├── LoginPage.jsx
    │   ├── DashboardPage.jsx         -> GET /api/dashboard/
    │   ├── ProjectsPage.jsx          -> GET/POST /api/projects/
    │   ├── ProjectDetailPage.jsx     -> project, team-leaders, tasks, activity
    │   ├── TaskDetailPage.jsx        -> task, status, comments, attachments, activity
    │   ├── MyWorkPage.jsx            -> GET /api/me/work/
    │   └── UsersPage.jsx             -> GET/POST /api/users/
    └── utils/
        ├── format.js          date formatting helpers
        └── roles.js           which role can see/do what, client-side
```

## What this covers

Matches your backend's actual permission rules (`permissions.py`) exactly:

- **Users** (`UserWritePermission`: Super Admin / Admin / Human Resource can write) —
  full create/edit form with every model field (image, DOB, gender, blood
  group, addresses, emergency contact, company name for Client), plus
  Activate / Deactivate / Restore actions. Giving the Super Admin, Admin or
  Client role is further restricted to Super Admin/Admin only, same as
  `PROTECTED_PROFILES` on the backend.
- **Catalog** (`ProfileWritePermission`: Super Admin/Admin only) — manage
  roles (Profiles) and the dropdown values used by projects/tasks (project
  type, project status, task status).
- **My Profile** — every logged-in user can view their own record. The
  backend only lets Admin/HR edit a user (no self-edit endpoint exists), so
  this page is read-only; ask an Admin/HR to change anything.
- **Forgot password** — the real OTP flow: send OTP → enter OTP + new
  password → reset. Needs `EMAIL_HOST_USER`/`EMAIL_HOST_PASSWORD` configured
  on the backend (already in your `settings.py`) so the OTP email actually
  sends.

## Notes

- Role-based visibility in the UI (who sees "Users", who can create a
  project, etc.) is a convenience only — the Django backend re-checks
  every permission independently, so nothing here is a real security
  boundary by itself.
- Tokens are kept in `localStorage` for simplicity. Fine for an internal
  tool used by your own team; don't use this pattern for a public,
  security-sensitive product without reviewing that tradeoff.
