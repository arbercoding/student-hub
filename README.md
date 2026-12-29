# Student Hub

A modern, responsive academic dashboard built for students using a **10-point ECTS grading system**. Track subjects and credits, simulate future grades, calculate the exact average needed to reach a target GPA, check scholarship eligibility, manage exams and assignments, and organize weekly classes—entirely in the browser with automatic `localStorage` persistence.

> **Privacy-first:** No backend, no account creation, and no external APIs required. All academic data stays locally in your browser.

---

## Features

- **Dashboard & Analytics** — At-a-glance KPI cards (weighted GPA, ECTS degree progress, scholarship eligibility, and open workload), a semester-by-semester & cumulative GPA trend chart, a 10-point grade distribution bar chart, upcoming exam countdowns, due assignments with quick completion, and today’s/next class day schedule.
- **Subjects, Grades & ECTS Manager** — Full CRUD with semester grouping, per-semester GPA summaries, search, filtering (by semester and status), sorting, decimal grades on a 10-point scale, and a configurable toggle to include or exclude failed grades in the weighted GPA.
- **GPA Simulator & Target Calculator**
  - **Target GPA Calculator:** Solves for the exact minimum weighted average needed across future ECTS credits, rounded safely so hitting it meets your target, with feasibility indicators (`Target Achievable`, `Already On Track`, `Not Reachable`) and min/max possible bounds.
  - **Future Grades Simulator:** Interactive what-if course rows with sliders (`4.0–10.0`), one-click import of unfinished subjects, and a live comparison bar chart.
- **Scholarship Eligibility Calculator** — Configurable scholarship tiers with minimum GPA, minimum earned ECTS, and no-failed-subject rules, inline next-term GPA gap calculations, and a hypothetical stats tester.
- **Exam Calendar** — Interactive Monday-first monthly calendar grid with exam markers, date filtering, live countdown badges, and full CRUD.
- **Assignment Manager** — Track deadlines, priorities (`low`, `medium`, `high`, `urgent`), completion status (`To Do`, `In Progress`, `Done`), overdue alerts, search/filters, sorting, and progress bar.
- **Weekly Class Timetable** — Color-coded weekly grid for lectures, labs, and seminars with optional Saturday view, weekly contact hours total, and a mobile day-tab layout.
- **Data Persistence, Backups & CSV Export** — Automatic `localStorage` saving, RFC-4180 CSV grade export (with UTF-8 BOM and spreadsheet formula-injection protection), full JSON backup/restore, sample dataset loader, and clear-all option.
- **Responsive Design & Theme Toggle** — Clean editorial UI tailored for desktop (sidebar navigation) and mobile (bottom navigation bar with expandable menu), with persistent light and dark modes respecting system preference.

---

## Tech Stack

- **UI & Language:** React 19, TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS 4
- **Charts & Icons:** Recharts, Lucide React
- **Testing & Linting:** Vitest, Oxlint
- **Storage:** Browser `localStorage`

---

## Weighted GPA Formula (10-Point ECTS)

$$\text{Weighted GPA} = \frac{\sum (\text{Grade}_i \times \text{ECTS}_i)}{\sum \text{ECTS}_i}$$

- **Default passing grade:** `5.0` (configurable in **Settings & Data**).
- **Earned ECTS:** Credits from subjects with `grade >= passingGrade`.
- **Failed grades toggle:** Choose whether graded subjects below the passing threshold count in the GPA denominator and numerator (they never count toward earned ECTS).

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (tested with Node 22)
- **npm** 9+

### Installation

```bash
git clone https://github.com/arbercoding/student-hub.git
cd student-hub
npm install
```

### Run Locally

```bash
npm run dev
```

Open the local URL printed by Vite in your browser. To preview from another device on the same private Wi-Fi network:

```bash
npm run dev -- --host
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Type-check with TypeScript and build the production bundle (`dist/`) |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest unit test suite |
| `npm run lint` | Run Oxlint across the project |

---

## Project Structure

```text
student-hub/
├── public/                 # Static assets (favicon, icons)
├── src/
│   ├── assets/             # Bundled image assets
│   ├── components/
│   │   ├── layout/         # Sidebar, TopBar, MobileNav, nav config
│   │   ├── ui/             # Modal, ConfirmDialog, Toast, EmptyState
│   │   ├── DashboardView.tsx
│   │   ├── GradesView.tsx
│   │   ├── SimulatorView.tsx
│   │   ├── ScholarshipView.tsx
│   │   ├── CalendarView.tsx
│   │   ├── AssignmentsView.tsx
│   │   ├── TimetableView.tsx
│   │   └── SettingsModal.tsx
│   ├── data/
│   │   └── seed.ts         # Fictional starter sample dataset
│   ├── hooks/
│   │   ├── useStudentData.ts
│   │   └── useTheme.ts
│   ├── types/
│   │   └── index.ts        # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── gpa.ts          # GPA, simulator, target solver & scholarship math
│   │   ├── gpa.test.ts     # 17 unit tests for GPA & eligibility logic
│   │   ├── csv.ts          # CSV export & JSON backup helpers
│   │   ├── csv.test.ts     # 6 unit tests for CSV escaping & backup parsing
│   │   ├── dates.ts        # Date parsing, countdowns & calendar grid helpers
│   │   ├── colors.ts       # Semantic accent palette map
│   │   ├── storage.ts      # Versioned localStorage persistence
│   │   └── id.ts           # Lightweight ID generator
│   ├── App.tsx
│   ├── index.css           # Tailwind v4 design tokens & themes
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Testing

The core GPA math, target GPA solver, future grade simulator, scholarship evaluator, CSV escaping (including formula-injection protection), and JSON backup parsing are covered by **23 unit tests**:

```bash
npm test
```

---

## Starter Data Notice

On first launch, Student Hub loads a **fictional sample Computer Engineering dataset** (defined in `src/data/seed.ts`) so charts, countdowns, and eligibility rules can be explored immediately. You can edit your profile, restore/export JSON backups, or clear all records anytime under **Settings & Data**.

---

## License

This project is open for personal and educational use. Add your preferred license file (such as `MIT`) before distributing.
