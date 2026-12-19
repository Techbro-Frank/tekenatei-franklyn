# Execution Plan: Skills + "The Office"

Two tracks:

- **Public site:** a proper Skills page, and "Software Engineer" becomes
  "Full Stack Software Engineer".
- **The Office:** Franklyn's private workspace behind the login, for tasks, a
  calendar, learning, a resource library, notes, goals, progress tracking and a
  daily log.

Work goes phase by phase. Each phase ends built, tested and deployed (or ready
to deploy).

Status key: ⬜ not started · 🟨 in progress · ✅ done

---

## Phase 1: Public site, Skills and title ✅

**Title change.** "Software Engineer" becomes "Full Stack Software Engineer" in
the typed hero titles, the About page, the metadata and the CV (HTML + PDF).

**Skills: where they go (decision).**
- A dedicated **`/skills` page** in the navbar. This is the main home for skills.
  It is grouped **by field**, with an animated tab or segment switcher between
  fields.
- A short **"Toolkit" strip on Home** shows the headline skills and links to
  `/skills`.
- A **"Built with" stack row on each case study** (AVAC, Caades, Corniche,
  Anli, Hello Sauri) shows the skills in real use.
- Each skill can link to the project where it was used, so it is proof, not
  just a list.

**Fields and contents** (draft, to confirm):

| Field | Skills |
| --- | --- |
| Frontend | React 19, Next.js (App Router), TypeScript, JavaScript (ES6+), HTML5, CSS3, Tailwind CSS (v3 and v4), shadcn/ui, Radix UI, Framer Motion, React Router, D3 / react-simple-maps / TopoJSON, responsive design, accessibility (a11y), Figma to code |
| Backend | Node.js, NestJS, REST API design, Python (Flask), PostgreSQL, MySQL, Drizzle ORM, SQLAlchemy, validation, authentication |
| Infrastructure & DevOps | Linux (Ubuntu), Shell / Bash scripting, command line, Git and GitHub, Vercel, Docker, GitHub Pages, Vite, ESLint, CI and deployments, web servers and load balancing (ALX System Engineering, to confirm) |
| Languages | C, Python, JavaScript, TypeScript, Shell |
| AI & Data | Python for AI, PyTorch, building AI assistants (genius.ai), LLM APIs, prompt engineering, PyCharm / Jupyter |
| Computer Science (C) | Data structures (stacks, queues, binary trees), sorting algorithms and Big O, memory management, Monty bytecode interpreter, The Maze Project |
| Cybersecurity | Linux hardening, networking fundamentals, ethical hacking (for fun), security-minded development |
| Product Management | Discovery, roadmapping, PRDs, prioritisation, agile/scrum, user research, analytics, launch |
| Project Management | Planning, scheduling, stakeholder management, risk, reporting, cross-functional delivery |
| Business Development | Market research, lead generation, partnerships, proposals and pitching, negotiation, CRM |
| Operations & Procurement | Sourcing, vendor management, supply chain (oil & gas, upstream to downstream), logistics, cost control, HSE |
| Leadership & Communication | Executive support, team leadership, writing (freelance since 2020), public speaking, documentation |

Not listed: MongoDB, which hasn't been used yet.

---

## Phase 2: Office foundation, auth and deploy ✅

- **API live:** deploy `backend/` to Vercel at **`api.tekenateifranklyn.tech`**.
  It shares the main domain, so the login cookie works safely.
- **Owner account:**
  - a `users` table, seeded once with `frankiperezi99@gmail.com`
  - only a **scrypt hash** of the password is stored; the password itself is
    never in code, git or files
  - no sign-up page: only this account can ever log in
- **Login and sessions:**
  - `POST /auth/login` sets an **httpOnly, Secure, SameSite cookie**, so
    JavaScript can't read it
  - a session lasts 30 days, and logout clears it
- **Brute-force protection:** a lockout after repeated failed attempts, plus
  rate limiting on the login endpoint.
- **Protected routes:** `/office/*` in the website redirects to `/login` unless
  signed in, and the API rejects every Office request without a valid session.
- **Change password** screen.
- **The Office shell:**
  - sidebar navigation: Dashboard, Tasks, Calendar, Spaces, Library, Notes,
    Goals, Log, Inbox
  - top bar with search and quick-add
  - follows the site themes, and works on mobile (the sidebar becomes a drawer)
- **Contact form → API:** website messages are saved to the database and show
  up in the Office **Inbox**. Email and WhatsApp stay as fallbacks.

## Phase 3: Spaces, the organisation system ✅

- **Spaces** are your big areas, for example:
  - Founder & Group CEO, Franklyn Group
  - Governor of Bayelsa State
  - Military Technology & Cybersecurity
  - AI Engineering / AI Full Stack Engineering
  - Business Development
  - IT Solutions
- Each space has an icon, a colour and a description.
- **Folders inside spaces**, nested as deep as needed, for example
  AI Engineering → Courses → LLM Apps.
- Every item (resource, note, task) can live in a space or folder, so one place
  holds everything about that area.
- The **space page** shows that space's resources, notes, tasks and progress
  together.

## Phase 4: Library, resources and learning ✅

- **Shopping list** (added at your request): things to buy with a picture (paste, drop or
  upload), quantity, price, size and shop link; tick them off one at a time.


- **Add a link → automatic preview card.** The API reads the page's title,
  description, image and site name. Links to private or internal network
  addresses are blocked, which stops this feature being used to reach other
  machines.
- **Resource types:**
  - article
  - YouTube video (plays inside the card)
  - course
  - book, with Want to read / Reading / Finished
  - PDF or document upload (stored privately in Vercel Blob)
  - plain link
- **Learning tracker:**
  - each course or book has a status and a progress % (or lessons done out of
    the total)
  - start and finish dates
  - its own notes
- **Library view:**
  - filter by space, type and status
  - grid of preview cards, or a list
  - tags

## Phase 5: Notes, documents and notepads ✅

- **Rich document editor:**
  - title
  - headings, lists, checklists, quotes, code blocks
  - links and images
  - **autosave** with a "Saved" indicator
- Documents live in any space or folder, with as many as you need, for example
  Military Technology → Drones → Notes.
- A **quick notepad** for fast scratch notes, each of which can be moved into a
  space later.
- Pin, search and recently edited lists. Notes can be attached to a resource or
  a course.

## Phase 6: Tasks and calendar ✅

- **Tasks:**
  - title, what it's about, date and time, duration, priority, status
    (To do / In progress / Done)
  - optional space
  - **"For" whom:** Franklyn by default, plus the Chairman or anyone else you
    add, each with their own colour and filter
- **Events:** meetings and appointments with start and end times.
- **Calendar:**
  - month, week and day views, plus an agenda list
  - click a day (for example the 21st) to add something to it
  - drag to reschedule
  - overdue and done items clearly marked
- **Reminders:** in-browser notifications while the site is open. Email
  reminders too, from Phase 8.
- **Recurring tasks**, for example daily, weekdays or weekly.

## Phase 7: Goals, progress and daily log ✅

- **Yearly goals and priorities:**
  - for example a **2027** board, with goals grouped by priority and space
  - each goal has measurable milestones, which can be linked to tasks
- **Progress tracking:** goal progress fills automatically as linked tasks and
  milestones are done, and courses and books add their progress.
- **Daily activity log:**
  - every day records what was done: tasks completed, notes written,
    resources added, learning progress
  - you can add manual entries and a short reflection for the day
- **Dashboard (home of The Office):**
  - Today: tasks, events and reminders
  - week at a glance
  - goal progress
  - currently learning
  - recent notes
  - streaks
  - new contact messages

## Phase 8: Polish and extras ✅

- **⌘K global search** across everything.
- Transitions and empty states everywhere; mobile and tablet checks.
- **Email reminders and a daily digest** (Resend).
- Data **export and backup**, error handling, more tests, and a final security
  review.

## After launch: Ventures and the Claude connector ✅

- **Ventures** (`/office/ventures`): Franklyn Group at the top and the companies
  under it (Tekena Advisory Limited, the digital literacy platform, AI Co-Learner,
  the shoe brand), each with its stage (idea → planning → building → launched),
  services and a "Name TBD" badge until the name is final. All editable.
- **Claude connector:** an MCP server at `https://api.tekenateifranklyn.tech/mcp`
  that Claude (claude.ai, desktop, mobile, Cowork) adds as a custom connector.
  OAuth 2.1 with PKCE and dynamic client registration; only Claude's callback
  hosts may register. The owner approves on `/office/connect`; Settings lists
  and disconnects apps. Tools: get_overview, search, create_task, update_task,
  create_note, log_expense, create_goal, add_shopping_item, add_log_entry,
  api_guide and office_api (any endpoint, except sign-in, approvals and jobs).

---

## After launch: Opportunities ✅

- **Opportunities** (`/office/opportunities`): events, scholarships, grants, pitches,
  hackathons and fellowships, for every year (no year in the name).
- Views: a month calendar (events on the days they run, application deadlines flagged
  on their own day), an Upcoming list by month, and an Undated list for rolling calls.
- Filters: category group, fit, status, graduates/NYSC, students, Nigeria/Niger Delta.
- Side panel per item: status tracking, next action (one tap to make it a task),
  eligibility answers, project ideas, autosaved notes, Copy to next year.
- Research sheets come in through **Import sheet** (CSV). Re-importing updates rows and
  keeps your status and notes. The data lives only in the database, never in the repo.
- Deadlines show on the dashboard, in the morning email, in ⌘K search and to Claude.

## Technical notes

- **Database (Neon Postgres, via Drizzle). Tables:**
  - `users`, `sessions`, `login_attempts`
  - `spaces`, `folders`
  - `resources`, `documents`
  - `people`, `tasks`, `events`
  - `goals`, `milestones`
  - `activity_log`, `messages`
- **API (NestJS):** one module per feature (auth, spaces, resources, documents,
  tasks, events, goals, activity). Every Office route needs a session.
- **Website (Next.js):** pages under `app/office/`, kept out of search engines,
  and using the same design system and themes as the public site.
- **Files:** Vercel Blob, private, served only to the signed-in owner.
- **Email (Resend):** daily digest at 06:00 Lagos time, reminder emails, and an
  alert for each new contact message. Needs on the API's Vercel project:
  `RESEND_API_KEY`, `MAIL_FROM` (an address on a domain verified in Resend;
  without it Resend's test sender only reaches the Resend account's own email),
  optional `MAIL_TO`, and `CRON_SECRET`. The schedule is the GitHub Actions
  workflow `.github/workflows/office-cron.yml`, which needs the same
  `CRON_SECRET` as a repository secret. `mail_log` stops repeats.
- **Search:** `GET /search?q=` across every module; ⌘K / Ctrl+K in The Office.
- **Backup:** `GET /export` (Settings → Download backup) returns everything as JSON.
- **Free-plan limits:** Neon free and Vercel Hobby are enough for one user. The
  existing pre-build guard stays.
