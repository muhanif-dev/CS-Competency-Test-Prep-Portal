# CS Competency Test Preparation Portal

Comprehensive Computer Science competency test preparation portal featuring topic-scoped practice, Full Mock Exams, AI quizzes, and a **Live Timed Quiz Examination System** with server-verified scoring and centralized administration.

## Stack

- **Frontend**: React 19, Vite, Tailwind CSS, React Router, Axios, Lucide React
- **Backend**: Express, MongoDB & Mongoose
- **AI Engine**: Google Gemini API

## Getting Started

Use Node.js 24 and a MongoDB connection for student accounts, saved attempts, and leaderboards.

### 1. Frontend Setup

```bash
npm ci
npm run dev
```

The frontend runs at `http://localhost:5173`. Copy the root `.env.example` to `.env` if you need to set `VITE_API_BASE_URL`. It defaults to `http://localhost:5000`.

### 2. Backend Setup

```bash
cd backend
npm ci
# Set your environment variables in backend/.env (refer to backend/.env.example)
npm run dev
```

Backend will run at `http://localhost:5000`.

### 3. Backend Environment Variables (`backend/.env`)

Configure the following variables in `backend/.env`:

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `MONGODB_URI` | MongoDB connection URI string | *Required for accounts and persistence* |
| `CLIENT_ORIGIN` | Comma-separated list of allowed frontend origins | `http://localhost:5173` in the example file |
| `JWT_SECRET` | Random secret for signing student tokens | *Required* |
| `JWT_EXPIRES_IN` | Lifetime of a student token | `15d` |
| `ADMIN_USERNAME` | Username for admin portal authentication | *Required* |
| `ADMIN_PASSWORD` | Password for admin authentication | *Required* |
| `ADMIN_JWT_SECRET` | Random secret for signing HMAC admin tokens (at least 32 characters) | *Required* |
| `GEMINI_API_KEY` | Server-side Google Gemini API key | *Required for AI quizzes* |
| `GEMINI_MODEL` | Gemini model for AI quiz generation | `gemini-3.5-flash-lite` |

Use distinct random secrets for student and admin tokens. Keep `.env` files out of source control. If a deployed frontend used `VITE_GEMINI_API_KEY`, rotate that key in Google AI Studio and set the replacement as `GEMINI_API_KEY` on the backend.

Practice quizzes can use the bundled question bank when MongoDB collections are empty. `npm run seed` in `backend` replaces question collections with bundled data. Use it only for a new database or when you intend to replace the questions.

### Checks and deployment

```bash
npm run lint
npm test
npm test --prefix backend
npm run build
npm run test:seo
```

GitHub Actions runs these checks on pull requests and pushes to `main`. Deploy the Vite app from the repository root and the Express API from `backend` as separate Vercel projects. Set the frontend's `VITE_API_BASE_URL` to the API deployment URL, then set the backend environment variables above using the deployed frontend origin in `CLIENT_ORIGIN`.

The frontend build generates the public HTML pages, `sitemap.xml`, `robots.txt`, and the custom `404.html` in `dist`. For Hostinger or another Apache-compatible host, publish the entire contents of `dist`, including the generated `.htaccess`. Run `npm run preview` to check the built site locally.

### Repairing Question Prompts

After MongoDB access is available, repair stored question prompts from the complete Markdown source and add missing, uniquely matched seed questions without replacing answer keys or deleting question records:

```bash
cd backend
npm run repair:question-prompts
```

Only uniquely matched prompts are updated or inserted; ambiguous matches are skipped and reported. Live quizzes also restore complete prompts from this Markdown source in the bundled question pool.

### Teacher access and quizzes

Teachers apply at `/teacher/request` with their name, university, university email, the official CS department email, and a password. They can also provide their mobile number and the CS Head of Department’s email. In **Admin → Teacher Access**, confirm the applicant’s faculty status with the university and click **Approve**. The teacher can then sign in with their university email and password. Requests from signed-in students or with existing student emails are blocked and recorded for review.

Set `TEACHER_JWT_SECRET` to a random secret of at least 32 characters. Use a different secret from the student and admin secrets. Applicants with older pending requests can complete them by submitting the updated form with the same university email.

From `/teacher/dashboard`, approved teachers can create a quiz, select questions from any subject in the bundled bank, add custom MCQs, and publish a draft. Publishing locks the questions and issues a link and a join code. Students sign in to submit once and receive a server-calculated score. The quiz owner can see submissions in the dashboard. Teacher quiz scores are stored as class quiz results.

For the integration test, set `TEACHER_TEST_MONGODB_URI` to a local MongoDB server such as `mongodb://127.0.0.1:27017`, then run `npm --prefix backend run test:teachers`. The test creates a temporary database.

## Key Features

1. **Full Mock Test**:
   - Comprehensive exam simulation sampling balanced questions across all 10 computer science subjects.
   - Accessible via the "Full Mock Test" navigation entry (`/practice/setup?competency=all`).

2. **Live Quiz Flow (`/live-quiz`)**:
   - Student enters candidate name and selects academic semester (Semester 1 to 8).
   - Selection of 20, 50, or 100 questions.
   - The browser displays a 30-second countdown for each question.
   - Race-condition guard preventing double submissions between clicks and timer timeouts.
   - Server-side scoring: correct answers are strictly stored on the server and never sent to the client browser.
   - End-of-quiz message: **"Result will be announced."**
   - Centralized result announcement: once announced by admin, the student status dynamically updates to **"Result announced"** with the full verified score report.

3. **Admin Examination Portal (`/admin`)**:
   - Protected with HMAC token authentication and constant-time credential verification.
   - Overview table of all live test attempts showing candidate name, semester, total questions, attempted, unanswered, correct, and incorrect counts.
   - Real-time announcement toggle for individual attempts or in bulk ("Announce All" / "Unannounce All").
   - Detailed question-by-question audit modal for authorized academic review.
