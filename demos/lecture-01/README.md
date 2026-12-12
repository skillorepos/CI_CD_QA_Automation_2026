# Lecture 1 demos: Version Control and CI/CD Fundamentals

Run the commands from the root of your BookNest clone. Use the Node.js version in [`.nvmrc`](../../.nvmrc) (`nvm install` and `nvm use` if you use nvm).

## 1. Run Playwright locally

Open [`package.json`](../../package.json) to find the `test` script and [`playwright.config.ts`](../../playwright.config.ts) to find the test directory, projects, and `webServer` settings. Leave `BASE_URL` unset so Playwright starts BookNest for you.

```bash
npm ci
npm run browsers:install
npm test
npm run report
```

`npm test` runs the API, `chrome` (Chromium), and `firefox` projects. Show the pass/fail summary in the terminal and the HTML report in `playwright-report/`. Per-test output, when produced (for example, a failure trace), goes to `test-results/`. No secrets are needed.

For Exercise 1, turn the commands into a CI checklist: check out the repository, set up Node.js from `.nvmrc`, run `npm ci`, install Chromium and Firefox with their Linux system dependencies, and run `npm test`.

## 2. Inspect Git and publish a small change

Start with a clean working tree in a practice repository or fork where the starter files are already committed. Check that `origin` points to a repository you can push to. If you already completed Exercise 2 on this clone, show that branch and commit instead of creating the branch again.

```bash
git status
git branch --show-current
git log --oneline -5
git remote -v
git switch -c feature/ci-course-readme
```

In the root [`README.md`](../../README.md), add this sentence under **Quick start**:

> For a browser-free check after installing dependencies, run `npm run test:api`.

Review the diff in VS Code Source Control or in the terminal. Stage only the README change, then commit and push:

```bash
git diff -- README.md
git add README.md
git diff --staged -- README.md
git commit -m "docs: document browser-free API test command"
git push -u origin feature/ci-course-readme
git status
```

On GitHub, show the branch and its commit. Optionally open a pull request into the practice repository's `main`. Pushing the branch doesn't merge it.

## 3. Read a workflow without running it

Open [the sample workflow](./playwright-ci.yml) in VS Code. Use it for Exercise 3: identify the events and branch filters, count the jobs, locate the runner, and match the `uses`, `with`, and `run` steps to the local checklist. Show the GitHub **Actions** tab separately: this sample won't appear there because it is outside `.github/workflows/`.

Save activation for Lecture 2, when you'll copy the sample to `.github/workflows/playwright-ci.yml`. The sample runs the tests but does not upload the HTML report to GitHub.
