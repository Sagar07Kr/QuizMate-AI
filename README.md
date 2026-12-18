# QuizMate AI 2.0

**[Open the live app](https://quizmate-ai-sagar07kr.vercel.app/)** · [Demo guide](docs/demo.md) · [Architecture](#architecture) · [Database](#database-structure) · [Local setup](#run-locally)

QuizMate turns a topic, class notes or a PDF into a multiple-choice quiz. After grading, **Smart Revision** generates a new question for each mistake. Once the learner clears those mistakes, the app schedules a later review of the full topic.

![QuizMate dashboard showing a weekly goal, one array question to revise, the quiz creator and progress](docs/dashboard.jpg)

## Try it in two minutes

1. Open [QuizMate](https://quizmate-ai-sagar07kr.vercel.app/), select **Consumer → Create account** and register with an email and a password of 12–128 characters. The free API may take a moment to wake up.
2. Choose **JavaScript basics** under **Quick practice**. For the first question, choose `items[1]` to simulate a mistake about array indexing. Finish the quiz and submit.
3. Select **Missed only** to inspect the explanation. Start a revision to test the same idea with a different question. Complete it and check **Smart Revision** for the next review date.
4. To test Gemini generation, return to the dashboard, choose **From notes**, paste the [sample paragraph](docs/demo.md#sample-notes) and generate five questions. The built-in Quick practice sets use hand-written questions and work independently of Gemini.

## Features and screenshots

These screenshots show the deployed app with a temporary learner and sample quizzes. Select any image for a full-size view.

| Review a mistake | Plan the next session |
| --- | --- |
| [![JavaScript answer review filtered to the missed array question](docs/review.jpg)](docs/review.jpg) | [![Study calendar with one revision and two scheduled recalls](docs/planner.jpg)](docs/planner.jpg) |
| **Track quiz history** | **Compare concept accuracy** |
| [![My quizzes with four completed rounds and a score chart](docs/history.jpg)](docs/history.jpg) | [![Learning insights showing overall accuracy and results by round type](docs/insights.jpg)](docs/insights.jpg) |

- **Quiz creation** supports 5, 10, 15 or 20 questions at three difficulty levels. PDF.js extracts text in the browser from a selection of up to 30 consecutive pages and 12,000 characters. Scanned pages need OCR first.
- **Answer review** includes the selected answer, correct choice, explanation and any verified excerpt. The AI tutor can explain a submitted question using related quiz material.
- **Study calendar** groups reviews by local date, tracks streaks and exports future reviews as a calendar file (.ics). Calendar exports omit quiz titles and do not sync automatically.
- **Learning insights** shows accuracy across first attempts, revision and recall. Filter by 7 days, 30 days or all time, then expand a concept to revisit the exact answers.
- **Challenges** let learners share an original completed quiz with a 12-character code. Each participant gets one attempt with shuffled options. Anonymous leaderboards give tied scores the same rank.
- **Accounts** store history, weekly goals and bookmarks. Consumers manage their own quizzes. Admins can view aggregate activity. Registration creates consumer accounts only.

## Problem and audience

A student preparing for a test can spend an entire evening rereading a chapter without finding out which parts they can actually recall. A score like 4/5 tells them how they did, but leaves them to decide what to practise next. QuizMate is designed for students with a short study window, a page of notes and a few concepts they need to check.

For example, a student who confuses the inputs and outputs of photosynthesis gets an explanation and a new question about what a plant needs to make sugar. Getting it right clears that concept from the current revision queue. The original result stays in the student's history.

[Roediger and Karpicke’s 2006 study](https://pubmed.ncbi.nlm.nih.gov/16507066/) found that students who practised recall retained more on delayed tests than students who repeatedly studied the material. That finding motivates the practice loop. The study did not evaluate QuizMate. A correct follow-up shows success on that question, and a later test would help measure lasting recall.

## Startup and open-source research

[Mindmax raised £2.5 million in pre-seed funding, reported on 5 November 2026](https://thenextweb.com/news/mindmax-ai-tutor-3-3m-pre-seed-memrise-founders). The startup serves people preparing for professional exams or learning workplace skills. Its tutor adapts short lessons to the learner's progress. Its [Google Play listing](https://play.google.com/store/apps/details?id=com.mindmax.prod) shows in-app purchases, a way to monetize individual learners.

QuizMate adapts the idea of personalized follow-up practice to a browser-based, student-controlled study session. Students supply their own material and choose the length and difficulty. Each revision round is linked to the exact answers they missed. The deployed assignment is free to try. A possible business model would keep starter quizzes free and charge for additional AI generation once a monthly allowance is exhausted.

[SurveyJS Form Library](https://github.com/surveyjs/survey-library) is an MIT-licensed reference for representing questions and choices as structured data. QuizMate uses its own React question components and Express grading logic. SurveyJS is a research reference, with no runtime dependency or copied template.

### Design choices

| Student need | Mindmax approach | QuizMate implementation |
| --- | --- | --- |
| Study a specific subject | Set a goal and follow personalized lessons | Paste lecture notes or enter a topic and choose the session length |
| Work through a mistake | Adjust later lessons using learner responses | Use the selected wrong answer to generate a new scenario about the same concept |
| See what changed | Track progress through lessons | Compare a revision with its parent and see the exact concepts still outstanding |

A useful pilot would ask students to try a five-question quiz, complete one revision, then answer unseen questions on the same concepts a week later. Track revision completion and delayed accuracy separately. These are proposed measures, with no student outcomes claimed.

## Architecture

```mermaid
flowchart TD
    A["Student browser · React, Tailwind CSS, Recharts"] -->|HTTPS| B["Vercel · Vite frontend"]
    B -->|"/api/* rewrite"| C["Render · Node.js and Express"]
    C --> D["Accounts and sessions"]
    C --> E["Quiz grading, study plans and challenges"]
    C --> F["Question generation and AI tutor"]
    D --> G[("MongoDB Atlas")]
    E --> G
    F -->|Structured requests| H["Google Gemini"]
    H -->|JSON responses| F
    F -->|Validated questions| E
```

The browser sends requests to the same site that serves the interface. [Vercel](vercel.ts) forwards API requests to [Express](server/app.js) on Render. The server authenticates the session, scopes records to the signed-in user and grades answers. The Gemini key and database URI stay on the backend.

### AI implementation and Smart Revision

1. **Generate.** [The Gemini client](server/gemini.js) requests structured JSON with a concept, prompt, four choices, correct index and explanation per question. It checks question counts, duplicate prompts, option uniqueness and answer indexes. A source excerpt is displayed only if it occurs in the submitted material.
2. **Grade.** [The quiz service](server/quiz.js) shuffles choices and hides the answer key until submission. The server compares the selected indexes with the stored answer key. Repeated submissions return the first saved score.
3. **Revise.** Gemini receives the missed questions, selected wrong answers and explanations. It must preserve each concept while changing the scenario. AI rounds move up one difficulty level at 80% or higher and down one below 60%, within Easy to Hard.
4. **Recall.** [The scheduler](server/learning.js) reconstructs each review plan from saved rounds. Perfect on-time recalls extend the interval from 1 to 3, 7, 14 and 30 days. Early practice restarts the same interval. A mistake resets it and prompts immediate revision.
5. **Explain.** The tutor selects the submitted question and up to two related items by keyword overlap. Gemini receives these items and available excerpts. The server only displays citations that match supplied question numbers.

## Database structure

[MongoDB Atlas](server/database.js) stores three collections. Each quiz document represents one round. Questions are embedded, and follow-up rounds link to the preceding attempt.

```mermaid
erDiagram
    users_v2 ||--o{ sessions_v2 : owns
    users_v2 ||--o{ quizzes_v2 : owns
    quizzes_v2 o|--o| quizzes_v2 : follows
    quizzes_v2 o|--o{ quizzes_v2 : hosts
    users_v2 {
        string _id PK
        string email UK
        string name
        string role
        int goal
        string salt
        string passwordHash
    }
    sessions_v2 {
        string _id PK
        string owner FK
        string role
        date expires
    }
    quizzes_v2 {
        string _id PK
        string owner FK
        string title
        string difficulty
        int round
        array questions
        array answers
        int score
        date completedAt
        string parent FK
        boolean recall
        date scheduledFor
        string invite
        string challenge FK
    }
```

The diagram shows selected fields. The optional `parent` field links consecutive rounds, while `challenge` identifies the host quiz for each participant copy. References are application-level IDs. MongoDB indexes enforce the following constraints.

| Collection | Storage and indexing |
| --- | --- |
| [users_v2](server/accounts.js) | Unique email addresses. Passwords are salted and hashed with scrypt. Account counters limit AI quiz generation. |
| [sessions_v2](server/accounts.js) | The session ID is a hash of a random cookie token. An expiry index removes expired sessions. The API checks expiry on every request. Sessions last seven days. |
| [quizzes_v2](server/app.js) | An index on owner and creation time supports history. A unique owner and parent pair prevents duplicate follow-ups. Active invite codes are unique. Each learner can have one attempt per [challenge](server/challenges.js). |

Each question stores its prompt, concept, options, answer index, explanation and optional excerpt and page. The answer array records the learner’s selections in question order. The browser keeps unfinished selections and elapsed time locally. QuizMate computes streaks, analytics and review dates from history.

## Run locally

Use Node.js 22.13 or newer, npm and MongoDB Community Server with the `mongod` command on your PATH. Alternatively, supply a MongoDB URI containing the database name.

1. From the project folder, run `npm ci`.
2. On a fresh checkout, copy `.env.example` to `.env`. Keep an existing configured file.
3. For AI generation, put a [Google AI Studio key](https://aistudio.google.com/apikey) in `GEMINI_API_KEY`. The default model is `gemini-3.1-flash-lite`. To connect to an existing database, set `MONGODB_URI`. Otherwise leave it empty.
4. Run `npm run dev` and open [QuizMate on localhost](http://127.0.0.1:5173).
5. Stop the server with Ctrl+C. Restart after changing the server code or environment file.

The default local database runs on 127.0.0.1 port 27188. The app keeps its database and log in the ignored `.local/` folder. The Express server serves both the UI and API. Use one running instance at a time. For a production build on your machine, run `npm run build` followed by `npm start`.

### Administration and deployment

To enable an admin, register an account you control and run `npm run make-admin -- your-email@example.com` against the intended database. Promotion invalidates existing sessions. Sign in again under **Admin**. The app does not verify email ownership or provide password recovery.

| Service | Configuration |
| --- | --- |
| [Vercel frontend](https://quizmate-ai-sagar07kr.vercel.app/) | Build with `npm run build` and serve `dist`. Set `RENDER_API_ORIGIN` to the backend HTTPS origin. |
| [Render API health](https://quizmate-ai-api-m6dt.onrender.com/healthz) | Use [render.yaml](render.yaml) for the Node service. Set `NODE_ENV=production`, `MONGODB_URI` and `GEMINI_API_KEY` on the server. Set `TRUST_PROXY_HOPS=1` only behind one trusted proxy. |
| MongoDB Atlas | Allow the backend’s outbound IP ranges and grant the application user read/write access to its database. Run `npm run check:atlas` from an allowed address to check connectivity and initialize indexes. An SRV URI without a database defaults to `quizmate`. |

The API allows six AI generation attempts per account per 60-second window. The tutor has a separate six-request limit per session per minute. Keep secrets out of Git. Selected study text goes to Gemini, and generated questions can contain excerpts. Avoid sensitive notes and verify AI explanations against course material.

## Checks

- `npm test` runs offline tests for input validation, grading, shuffling, answer privacy and revision.
- `npm run test:integration` exercises the running app and default local MongoDB using a temporary test ID. It checks browser separation, repeated submissions and concurrent revision requests.
- `npm run test:live` uses the configured Gemini key to generate a small quiz and one revision. This consumes API quota.
- `npm run format` formats the source and tests with Prettier.

[Presentation guide and reproducible demo](docs/demo.md)

## Future scope

- Measure retention by comparing answers on unseen questions a week after revision.
- Add OCR for scanned lecture notes and let learners check the extracted text before generating questions.
- Add verified email recovery and optional reminders for due reviews.
