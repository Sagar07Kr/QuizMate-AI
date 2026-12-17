# QuizMate AI 2.0

Phase 1 lives on `codex/quizmate-ai-2.0`. The [assignment version](https://github.com/Sagar07Kr/QuizMate-AI/tree/main) stays on main. The screenshots below show that earlier version.

## Phase 1

- **Profiles and goals** — open the profile menu to set your name and weekly target. The weekly counter starts Monday in your browser's time zone and includes completed revisions.
- **Bookmarks** — save any quiz from the library or quiz header. Open the dashboard’s saved count to view bookmarks. Search also matches PDF filenames.
- **PDF quizzes** — select a text-based PDF up to 20 MB. Preview up to 30 consecutive pages and 12,000 characters. PDF.js extracts text locally. Only the selected text goes to Gemini. The server saves the filename, selected page range and matching excerpts with the quiz. Page numbers refer to the file’s page order. Repeated excerpts use the first matching selected page. Scanned pages need OCR first.
- **Optional Google sign-in** — create a [Google OAuth web client](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) with JavaScript origins `http://localhost` and `http://localhost:5173`. Put `GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com` in the ignored `.env.local`, restart and open [localhost](http://localhost:5173). Use the profile menu. No client secret is needed. Google’s server library verifies the ID token before the app issues an HTTP-only session cookie. Sessions expire after 30 days or on sign-out.
- **Data separation** — guest and Google libraries stay separate. Signing out returns to guest mode. Google profiles sync completed attempts, bookmarks and goals. Unsubmitted selections stay in local storage. MongoDB uses separate quizzes_v2, profiles_v2 and sessions_v2 collections.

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
| Storage | MongoDB stores quizzes, answers, scores and the parent ID of each revision. The server identifies the guest or signed-in session using a cookie. |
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

Guest mode uses one browser profile. Clearing the cookie removes access to that history. Unfinished answers and elapsed time are stored in the browser. Using a different browser or hostname starts a separate profile. Model availability and quotas vary. If a request fails, retry or use Quick practice.

## Checks

- `npm test` runs offline tests for input validation, grading, shuffling, answer privacy and revision.
- `npm run test:integration` exercises the running app and default local MongoDB using a temporary test ID. It checks browser separation, repeated submissions and concurrent revision requests.
- `npm run test:live` uses the configured Gemini key to generate a small quiz and one revision. This consumes API quota.
- `npm run format` formats the source and tests with Prettier.

[Presentation guide and reproducible demo](docs/demo.md)

## Release status and future scope

The [public source code](https://github.com/Sagar07Kr/QuizMate-AI) is available for local use. The live URL, personal portfolio link and YouTube demonstration are planned for the release phase. Before public hosting, configure hosted storage, add request limits for AI generation and review browser session settings.

Potential improvements include spaced review reminders, delayed recall checks and shared study groups.
