# QuizMate AI 2.0

Development continues on `codex/quizmate-ai-2.0`. The [assignment version](https://github.com/Sagar07Kr/QuizMate-AI/tree/main) stays on main. The screenshots below show that earlier version.

## Phase 7 — Atlas and hosting

Set `MONGODB_URI` in the ignored local environment file and in the host’s secret settings. Use a dedicated Atlas user with read/write access to the QuizMate database. Allow the application’s outbound addresses in Atlas. An SRV URI without a database defaults to `quizmate`. Set `MONGODB_DB` to override it. Local data is separate and is not automatically copied.

For split hosting, run `npm run check:atlas` first. This initializes the QuizMate indexes on Atlas. Use `render.yaml` on `codex/quizmate-ai-2.0` for the API. Allow the Render service’s outbound IPs in Atlas and set the MongoDB and Gemini secrets on Render. Verify the service’s `/healthz` endpoint. Deploy the same branch on Vercel with `RENDER_API_ORIGIN` set to the Render HTTPS origin without a path. The frontend forwards `/api` requests to Render. Keep the database and Gemini credentials off Vercel.

For single-service hosting, deploy the 2.0 branch using the Dockerfile or run `npm ci --include=dev && npm run build` and then `npm start` with `NODE_ENV=production`. Provide `GEMINI_API_KEY` as a server secret. Hosted mode requires the database URI and HTTPS cookies. Set `TRUST_PROXY_HOPS=1` only behind one trusted proxy that overwrites forwarded headers. The service uses `PORT`. Check `/healthz` for database readiness.

## Phase 6 — security and release checks

AI quiz creation, AI revision and AI recall share six generation attempts per account in a 60-second window. Failed generation attempts also count. Quick practice stays available. The tutor has its own limit. API responses use no-store, and QuizMate blocks framing and browser requests marked as cross-site POSTs.

Run `npm test` and `npm run build`. With the default local server running, use `npm run test:integration` to check headers, account isolation, AI limits, grading, revision and challenges with temporary accounts.

## Phase 5 — learning insights

Open **My quizzes → Learning insights** or use the link above your reviewed answers. Choose the last 7 days, last 30 days or all time. Each correct answer contributes equally to accuracy. First attempts include challenges, and revision and recall are shown separately. Unfinished rounds are excluded. The date filters include today in your local time zone.

Concepts appear from lowest accuracy to highest. Matching ignores capitalization and extra whitespace. Expand a concept and select a question to revisit its explanation and tutor. Small samples can give extreme percentages, so check the counts beside each score.

## Phase 4 — study calendar

Open **Smart Revision** after completing a quiz. Select a date to filter reviews or use the arrows to browse upcoming weeks. Today includes overdue rounds. Unfinished rounds appear separately. Streaks count local days with at least one submission. Yesterday’s streak remains active until today ends.

**Export reminders** downloads future reviews as a single .ics file. Import it in a calendar app to create 15-minute events with a reminder at each due time. Notification behavior depends on the calendar app. The export excludes quiz titles and answers. It is a snapshot, so remove outdated events when a schedule changes. No email service or additional API key is needed.

## Phase 3 — quiz challenges

1. Complete an original quiz and open **Challenges**. Select the quiz and create an invite code. Each original quiz can host one challenge.
2. Share the 12-character code with someone signed in to the same server. For a local demo, use a second account in a private browser window.
3. The second learner joins and gets a saved copy with shuffled answer choices. Opening the code again resumes that attempt. After submission, select **View leaderboard**. Use **Refresh** to see new scores. Equal scores share a rank.
4. The host can permanently close invites. Existing players keep their attempts and can still finish. Hosts do not compete.

Anyone signed in with the code can join while invitations are open. Check the title, concepts, questions, choices and explanations for sensitive information before sharing. The copy omits document metadata, saved source excerpts and the host’s answers. Leaderboards use player numbers. Joining and scoring need no external API key.

## Phase 2

- **Study plan** — the dashboard recommends the next round. Smart Revision lists missed concepts first, then scheduled reviews. Resume an unfinished round there. The server calculates each learner’s schedule from their MongoDB submissions.
- **Spaced recall** — correct missed questions immediately. A perfect result schedules all original concepts for tomorrow. Perfect reviews started on or after their due date extend the interval to 3, 7, 14 and finally 30 days. Perfect early practice restarts the current interval. A mistake resets the schedule.
- **Adaptive difficulty** — AI follow-ups move up one level at 80% or higher and down one below 60%, within Easy to Hard. Built-in practice stays Easy and alternates between two question sets.
- **AI tutor** — after submission, choose Ask AI tutor beside an answer. Keyword matching selects the current item and up to two related items from that quiz. Gemini receives your question, choices, selected and correct answers, explanations and available excerpts. Expand a citation to inspect the saved excerpt or explanation. Check generated answers against your course material. Tutor requests use the existing Gemini key and are limited to six per session per minute.

## Phase 1

- **Profiles and goals** — open the profile menu to set your name and weekly target. The weekly counter starts Monday in your browser's time zone and includes completed revisions.
- **Bookmarks** — save any quiz from the library or quiz header. Open the dashboard’s saved count to view bookmarks. Search also matches PDF filenames.
- **PDF quizzes** — select a text-based PDF up to 20 MB. Preview up to 30 consecutive pages and 12,000 characters. PDF.js extracts text locally. Only the selected text goes to Gemini. The server saves the filename, selected page range and matching excerpts with the quiz. Page numbers refer to the file’s page order. Repeated excerpts use the first matching selected page. Scanned pages need OCR first.
- **Sign in** — select Consumer and Create account. Use an email address and a password of 12–128 characters. Passwords are salted and hashed using Node's scrypt. An HTTP-only session cookie expires after seven days. Sign out from Profile.
- **Admins** — first register a consumer account you control. With the local server running, use a second terminal to run `npm run make-admin -- your-email@example.com` with that exact address. Refresh and sign in under Admin. Promotion ends existing sessions. Only promote an account you created and verified yourself. The app does not verify email ownership or provide email recovery. Admin overview shows usage counts without exposing individual quiz answers.
- **Storage** — accounts, quiz history and sessions use users_v2, quizzes_v2 and sessions_v2 in MongoDB. The assignment collections stay separate. Previous guest records are not automatically linked to new accounts.

QuizMate helps students turn a topic or class notes into a short multiple-choice quiz. **Smart Revision** follows each mistake with a different question about the same concept. The student can check what they learned without repeating the whole quiz.

![QuizMate dashboard showing the quiz creator, study progress and quick practice](docs/dashboard.jpg)

## Problem and audience

A student preparing for a test can spend an entire evening rereading a chapter without finding out which parts they can actually recall. A score like 4/5 tells them how they did, but leaves them to decide what to practise next. QuizMate is designed for students with a short study window, a page of notes and a few concepts they need to check.

For example, a student who confuses the inputs and outputs of photosynthesis gets an explanation and a new question about what a plant needs to make sugar. Getting it right clears that concept from the current revision queue. The original result stays in the student's history.

[Roediger and Karpicke’s 2006 study](https://pubmed.ncbi.nlm.nih.gov/16507066/) found that students who practised recall retained more on delayed tests than students who repeatedly studied the material. That finding motivates the practice loop. The study did not evaluate QuizMate. A correct follow-up shows success on that question, and a later test would help measure lasting recall.

## Startup and open-source research

[Mindmax raised £2.5 million in pre-seed funding, reported on 5 November 2026](https://www.eu.vc/p/mindmax-raises-2-5m-ai-tutor). The startup serves people preparing for professional exams or learning workplace skills. Its tutor adapts short lessons to the learner's progress. Its [Google Play listing](https://play.google.com/store/apps/details?id=com.mindmax.prod) shows in-app purchases, a way to monetize individual learners.

QuizMate adapts the idea of personalized follow-up practice to a browser-based, student-controlled study session. Students supply their own material and choose the length and difficulty. Each revision round is linked to the exact answers they missed. The prototype is free to use locally. A possible business model would keep starter quizzes free and charge for additional AI generation once a monthly allowance is exhausted.

[SurveyJS Form Library](https://github.com/surveyjs/survey-library) is an MIT-licensed reference for representing questions and choices as structured data. QuizMate uses its own React question components and Express grading logic. SurveyJS is a research reference, with no runtime dependency or copied template.

### Design choices

| Student need | Mindmax approach | QuizMate implementation |
| --- | --- | --- |
| Study a specific subject | Set a goal and follow personalized lessons | Paste lecture notes or enter a topic and choose the session length |
| Work through a mistake | Adjust later lessons using learner responses | Use the selected wrong answer to generate a new scenario about the same concept |
| See what changed | Track progress through lessons | Compare a revision with its parent and see the exact concepts still outstanding |

A useful pilot would ask students to try a five-question quiz, complete one revision, then answer unseen questions on the same concepts a week later. Track revision completion and delayed accuracy separately. These are proposed measures, with no student outcomes claimed.

## Features

- **Create a quiz** from a topic or 40–12,000 characters of notes. Choose Easy, Medium or Hard and 5, 10, 15 or 20 questions.
- **Quick practice** offers three five-question quizzes with paired revision questions. These work without a Gemini key.
- **Take a quiz** with an elapsed timer, question navigation and automatic local progress saving. Leave and resume from the same browser.
- **Check the source** in notes mode. The server only displays an excerpt when the exact text occurs in the supplied notes. A matching passage helps students check the answer but cannot guarantee factual correctness.
- **Review answers** with a percentage score, the correct choice and an explanation for each question.
- **Smart Revision** creates one follow-up per mistake. Only outstanding items continue to the next round. Compare previous answers, see which concepts were answered correctly this time, or filter the review to missed answers.
- **My quizzes** stores original and revision attempts. Search by title or missed concept and filter by completion status or revision. The chart shows up to ten recent scores after two completed attempts. Dashboard accuracy is total correct answers divided by total questions across all completed attempts.
- Switch between light and dark themes. Click the profile initial to change the greeting.

| Answer review | Score history |
| --- | --- |
| [![Answer review and revision action](docs/review.jpg)](docs/review.jpg) | [![Quiz history and recent score chart](docs/history.jpg)](docs/history.jpg) |

## Run locally

Use Node.js 22.13 or newer, npm and MongoDB Community Server with the `mongod` command on your PATH. Alternatively, supply a MongoDB URI containing the database name.

1. From the project folder, run `npm ci`.
2. On a fresh checkout, copy `.env.example` to `.env`. Keep an existing configured file.
3. For AI generation, put a [Google AI Studio key](https://aistudio.google.com/apikey) in `GEMINI_API_KEY`. The default model is `gemini-3.1-flash-lite`. To connect to an existing database, set `MONGODB_URI`. Otherwise leave it empty.
4. Run `npm run dev` and open [QuizMate on localhost](http://127.0.0.1:5173).
5. Stop the server with Ctrl+C. Restart after changing the server code or environment file.

The default local database runs on 127.0.0.1 port 27188. The app keeps its database and log in the ignored `.local/` folder. The Express server serves both the UI and API. Use one running instance at a time. For a production build on your machine, run `npm run build` followed by `npm start`.

## Implementation

| Layer | Tools and responsibility |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Lucide icons and Recharts. The dashboard and quiz screens live in `src/`. |
| API | Node.js and Express. `server/app.js` handles creation, history, submission and revision requests. |
| Storage | MongoDB stores quizzes, answers, scores and the parent ID of each revision. The server identifies the signed-in session using a cookie. |
| AI | `server/gemini.js` sends a structured request to the [Gemini API](https://ai.google.dev/gemini-api/docs/generate-content/structured-output). |
| Grading | `server/quiz.js` shuffles options, keeps the answer key on the server until submission and computes the score. |

### How Smart Revision works

1. Gemini returns a title and a list of questions. Each question has a concept, four choices, a correct answer index and an explanation. The server checks the count, answer indexes, unique prompts and distinct options before saving.
2. On submission, the server compares choices against the saved answer key. The first submission determines the score.
3. When a student requests revision, the server sends Gemini the missed questions, explanations and selected distractors. It asks for new scenarios in the same concept order. The server rejects repeated prompts from the missed set and changed concept labels.
4. The app records the revision as a child of the previous attempt. Starting that revision again opens the existing round. A perfect score ends the chain.
5. Built-in practice uses two hand-written questions per concept, alternating across repeated rounds. Generated quizzes use Gemini for fresh follow-ups.

### Data and limitations

Keep the key in the server environment. Do not put it in frontend code or commit it. Topics and pasted notes go to Google for generation. QuizMate stores the resulting questions and answers, without a separate copy of the original notes. Questions may still contain excerpts. Avoid sensitive material and check generated answers against course sources.

Sign in with the same account to access saved quizzes. Unfinished answers and elapsed time are stored in the browser.  Model availability and quotas vary. If a request fails, retry or use Quick practice.

## Checks

- `npm test` runs offline tests for input validation, grading, shuffling, answer privacy and revision.
- `npm run test:integration` exercises the running app and default local MongoDB using a temporary test ID. It checks browser separation, repeated submissions and concurrent revision requests.
- `npm run test:live` uses the configured Gemini key to generate a small quiz and one revision. This consumes API quota.
- `npm run format` formats the source and tests with Prettier.

[Presentation guide and reproducible demo](docs/demo.md)

## Release status and future scope

The [public source code](https://github.com/Sagar07Kr/QuizMate-AI) is available for local use. Hosting is planned for a later release. Before public hosting, configure hosted storage and verify HTTPS, proxy and session cookie settings.

Potential improvements include email review reminders and shared study groups.
