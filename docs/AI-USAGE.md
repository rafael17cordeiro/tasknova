# AI-Assisted Development

## 1. Was AI used?

Yes. The AI assistant **Claude** (Anthropic) was used throughout the project as a pair-programming and review assistant, in a chat interface. The developer decided the scope and architecture, ran every command, read and tested every change, and made every commit. The assistant never had direct write access to the repository.

| Phase                          | How the assistant was used                                                                                                     |
| :----------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| Milestones M0 to M4            | Step-by-step guidance for each milestone: structure, SQL schema, Express routes and controllers, React components, Dockerfiles |
| Code understanding             | A walkthrough of each file, so the developer could explain every part of the code                                              |
| Documentation                  | Drafts of the README and of the project report, reviewed and corrected by the developer                                        |
| Review feedback (this section) | Analysis of each issue raised in the review, then an implementation plan, a fix, and a verification for each one               |

Rules the developer followed when using the assistant:

- Every suggestion was run and tested locally before being committed.
- Errors found while testing (wrong paths, Windows-specific problems, a failing health check) were reported back and fixed in the next step.
- Secrets (`.env` files) were never shared with the assistant or committed.
- Changes with side effects were checked against the real behavior of the application, not against the assistant's description of it.

## 2. Configuration file

The repository contains a [`CLAUDE.md`](../CLAUDE.md) file in its root. AI coding tools that support project instruction files read it at the start of a session. It describes:

- the repository structure and the purpose of each folder;
- the commands to run, test and build the application;
- the rules every change must follow (validate all input with Zod, parameterized SQL, user-scoped queries, no secrets in Git, only port 8080 published, English only);
- a **definition of done** that lists the checks a change must pass before it is accepted.

Each rule in the file comes from a real problem in this project. The validation, port and secret rules, for example, come from the review feedback described below.

## 3. Case study: server-side input validation

### 3.1 The problem

The review reported that the API did not validate input comprehensively: invalid data types or identifiers returned `500 Internal Server Error` instead of `400 Bad Request`, and the feedback asked for Zod.

### 3.2 Prompt

The assistant received the review text and this request (translated from Portuguese):

> Tell me step by step how to solve each of these problems. Only move to the next problem when I say so. For now, give me problem 1 (input validation).

### 3.3 Process

1. **Measure first.** Before changing any code, the assistant wrote a test suite (`backend/tests/api-validation.mjs`) with 74 checks: valid requests, wrong data types, missing bodies, malformed JSON, invalid identifiers, ownership rules and partial updates. It was run against the **original code** to show exactly what was broken.
2. **Implement.** The assistant proposed one Zod schema per input in `backend/src/validation/schemas.js`, a `validate` middleware (`backend/src/middleware/validate.js`) applied in each route, controllers that read the cleaned data from `req.validated`, and a central error handler in `server.js` (malformed JSON returns `400`, unknown routes `404`, any other error `500`).
3. **Review the behavior changes.** The assistant listed every place where the API behavior changed on purpose (stricter email check, password limited to 72 characters, an empty `PUT` body returns `400`). The developer reviewed and accepted them.
4. **Verify.** The same 74 checks were run against the new code, locally and through the Nginx proxy in Docker.

### 3.4 Evidence

The suite was run twice by the developer, with the same test file:

| Run                                         | Code                                         | Passed   | HTTP 500 errors |
| :------------------------------------------ | :------------------------------------------- | :------- | :-------------- |
| [Before](ai-evidence/validation-before.txt) | Commit `81e85dd` (before the validation fix) | 27 of 74 | 14              |
| [After](ai-evidence/validation-after.txt)   | Current `main`, through Nginx on port 8080   | 74 of 74 | 0               |

The two result files were produced with the test labels in Portuguese. The labels were translated into English afterwards; the status codes, the order of the checks and the totals are unchanged.

The last line of each result file is the summary (`27/74 tests passed; 500 errors: 14` and `74/74 tests passed; 500 errors: 0`).

**Examples from the "before" run** (test numbers refer to the result file):

| Test | Request                                | Before                | After |
| :--- | :------------------------------------- | :-------------------- | :---- |
| 5    | Register with a numeric `name`         | `500 Server error`    | `400` |
| 8    | Register without a body                | `500 Server error`    | `400` |
| 19   | Create a project with a numeric `name` | `500 Server error`    | `400` |
| 26   | `DELETE /projects/99999999999`         | `500 Server error`    | `400` |
| 57   | `PUT /tasks/99999999999`               | `500 Server error`    | `400` |
| 29   | `DELETE /projects/1.5`                 | `200 Project deleted` | `400` |

Test 29 exposed a bug that the review did not mention. The old code converted `1.5` to the number `1`, so a malformed identifier **deleted a real project**. In the "before" run this removed the project that the suite itself had created, and most of the later checks (27 of them) failed with `Project not found` or `Task not found` as a consequence.

### 3.5 What the developer did

- Created the branch `fix/server-validation`, installed `zod`, copied the files and read each one.
- Ran the suite, found that it needs the backend to be running first, and fixed the setup.
- Checked in the browser that registration, login, projects and tasks still work.
- Confirmed the old behavior independently by running the suite on a separate copy of the old commit (`git worktree`).
- Opened and merged the pull request (`#1`).

## 4. Limitations

- The assistant can suggest incorrect code or wrong assumptions about the environment. This is why every change had to be run before it was accepted, and why the verification above exists.
- The automated suite only covers the API validation. There are no frontend tests and no CI pipeline yet.
