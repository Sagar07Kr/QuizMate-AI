# QuizMate AI presentation guide

Aim for seven minutes. Use the live app and real answers. Keep the API key, environment files and private notes off screen.

| Time | Show | Explain |
| --- | --- | --- |
| 0:00–0:45 | Dashboard | A student has ten minutes before a test. They need to find out what to practise next. |
| 0:45–1:35 | [Startup research](../README.md#startup-and-open-source-research) | Explain Mindmax’s audience, funding, adaptive lessons and in-app purchases. Describe why QuizMate lets students bring their own material. |
| 1:35–2:30 | From notes | Paste the sample below and choose five easy questions. Explain how Gemini supplies questions and the server shuffles choices. |
| 2:30–3:30 | Quiz | Answer one question incorrectly on purpose. Show the timer, navigate backwards, then submit. |
| 3:30–4:25 | Answer review | Filter to missed answers. Compare the selected option, answer key, explanation and any matching excerpt with your notes. |
| 4:25–5:30 | Smart Revision | Start the follow-up. Point out how the scenario changed. Submit and compare with the original round. |
| 5:30–6:20 | My quizzes and source code | Filter to revisions. Explain how React, Express, MongoDB and Gemini interact. Show the grading and validation functions. |
| 6:20–7:00 | Limitations and plans | Explain how to check AI answers against the notes. Show the study calendar, discuss OCR for scanned pages and open the [live app](https://quizmate-ai-sagar07kr.vercel.app/) from your portfolio. |

## Sample notes

> A triangle has three sides and three vertices. The interior angles of a Euclidean triangle add up to 180 degrees. A right triangle has one angle of 90 degrees. An equilateral triangle has three equal sides. An isosceles triangle has at least two equal sides. A scalene triangle has no equal sides.

## Repeatable practice demo

If Gemini is unavailable, open Solar system under Quick practice. Choose Earth for the first question, then Jupiter, Mars, A star and About 365 days. The expected score is 4/5. The follow-up asks about the planet inside Venus’s orbit. Answer Mercury to clear the remaining mistake. Explain that this practice set uses hand-written pairs. Show a saved AI quiz separately.

## Code walkthrough

- [Generation](../server/gemini.js) requests JSON, validates each question and checks excerpts against the original notes.
- [Grading](../server/quiz.js) hides the correct answers before submission and collects the learner’s actual wrong choices.
- [API](../server/app.js) connects a revision to its parent and returns an existing round on repeated requests.
- [Results](../src/Quiz.jsx) compares the two rounds. If several questions share a concept, one remaining miss keeps it open.

## Submission checks

Connect the personal domain to a portfolio with a link to the deployed app. Verify the repository, portfolio, app and public or unlisted video in a signed-out browser. The assignment requires a 5–10 minute video.
