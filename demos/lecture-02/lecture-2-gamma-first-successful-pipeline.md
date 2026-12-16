# Lecture 2 — Your First Successful Pipeline


# 1. Agenda

**Part 1 — Build and start the first CI run**
- Connect the Playwright project from the previous course to GitHub Actions
- Create a workflow that installs dependencies and runs browser tests
- Trigger a workflow and inspect the execution logs

**Part 2 — Publish artifacts and HTML reports**
- Understand artifacts and how they differ from dependency caches
- Inspect the Playwright HTML reporter configuration
- Upload reports and test output, including when tests fail
- Download and inspect the report from GitHub Actions

**Part 3 — Environment variables and secrets**
- Understand workflow, job, and step environment variables
- Use GitHub repository variables for non-sensitive configuration
- Store credentials in GitHub Actions secrets
- Pass configuration safely to Playwright tests

**Part 4 — Practical demonstration and review**
- Build the complete workflow
- Trigger a successful run and inspect the result
- Introduce a controlled test failure and verify report collection
- Configure a variable and a dummy secret

---

# Today's Learning Outcomes

By the end of this lecture, you should be able to:

- Create a GitHub Actions workflow for an existing Playwright project.
- Trigger a workflow by pushing code or opening a pull request.
- Read workflow logs and identify the step that failed.
- Identify how the Playwright HTML reporter is configured.
- Upload and download reports and test results as workflow artifacts.
- Pass environment variables and secrets to Playwright tests safely.

**The target:** Every student finishes with a working pipeline and a downloadable Playwright report.

## Connect to Lecture 1

In Lecture 1, we learned:

- Why CI/CD matters to automation engineers.
- How Git and GitHub support collaboration.
- What workflows, jobs, steps, runners, and actions are.
- Where workflow YAML files are stored.

**Today we move from understanding a workflow to running one.**
---

## Workflow examples for the live demo

| Stage | Commented YAML | What to show |
|---|---|---|
| 1 | [First CI run](./01-playwright-ci.yml) | Run all BookNest tests on a GitHub-hosted runner. |
| 2 | [Reports and diagnostics](./02-playwright-artifacts.yml) | Download the HTML report and prove it survives a test failure. |
| 3 | [Variables and secrets](./03-playwright-configuration.yml) | Select a Playwright project with `TEST_PROJECT`, then run manually on `main` to check a dummy secret. |

These are complete versions of the **same workflow**. For the live demo, use a training repository or fork with Actions enabled. On GitHub, edit the [workflow placeholder](../../.github/workflows/playwright-ci.yml) from the **Code** tab and paste one stage at a time. If the placeholder isn't present, create `.github/workflows/playwright-ci.yml`. The copies in `demos/lecture-02/` don't run on their own.

---

# Start with the Project You Already Have

Use the BookNest project from Lecture 1:

```text
CI_CD_QA_Automation_2026/
├── libs/booknest/
├── e2e/tests/
├── playwright.config.ts
├── package.json
├── package-lock.json
├── .nvmrc
├── .gitignore
└── README.md
```

Before starting, check:

- Can the tests run locally?
- Is `package-lock.json` committed?
- Does the project have a test command?
- Is the project pushed to GitHub?

---

# What Does a Successful CI Run Mean?

A first successful pipeline should:

1. Start automatically after a code change.
2. Create a clean runner environment.
3. Check out the repository.
4. Install the expected Node.js version and dependencies.
5. Install Chromium and Firefox.
6. Execute the tests.
7. Publish the test report.

**Success means the workflow completed as configured—not that every possible application defect has been ruled out.**

---

# Local Execution vs CI Execution

**Local execution** uses your computer, installed tools, local configuration, and current files.

**CI execution** uses a fresh runner and the files committed to the repository.

```bash
# Local execution
npm ci
npm run browsers:install
npm test
```

The workflow needs to repeat these setup and execution steps consistently.

## The CI Run Lifecycle

```text
Push code to GitHub
        ↓
GitHub detects the event
        ↓
A workflow run is created
        ↓
A runner starts the job
        ↓
Repository and dependencies are prepared
        ↓
Playwright tests execute
        ↓
Reports and test output are uploaded
        ↓
The run displays its final status
```

A workflow run is an execution of the workflow. Each run can contain one or more jobs, and each job contains steps.
---

# What Can Trigger a Workflow?

Common workflow triggers include:

- `push` — a commit is pushed to a branch.
- `pull_request` — a pull request is opened or updated.
- `workflow_dispatch` — a user starts a workflow manually.
- `schedule` — a workflow runs on a schedule.
- `release` — a release event occurs.

For this lecture, we will use `push`, `pull_request`, and `workflow_dispatch`.

## Automatic and Manual Runs

A workflow can listen for more than one event.

```yaml
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:
```

- Push a commit to `main` to start an automatic run.
- Open or update a pull request targeting `main` to start another run.
- Once the workflow is on the default branch, use **Actions → Playwright CI → Run workflow** to start a manual run.

Check the repository's actual default branch. It may be named `main` or `master`.
---

# Prepare the Repository

Before adding the workflow:

- Push the Playwright project to a GitHub repository.
- Make sure `package.json` and `package-lock.json` are committed.
- Make sure `playwright.config.ts` is committed.
- Confirm that the test command works locally.
- Make sure generated files are excluded from Git when appropriate.

Example `.gitignore` entries:

```gitignore
node_modules/
playwright-report/
test-results/
.env
```

**Do not commit credentials or local `.env` files.**

## Where Does the Workflow File Belong?

GitHub Actions automatically discovers workflow files inside:

```text
.github/workflows/
```

Create a file such as:

```text
.github/
└── workflows/
    └── playwright-ci.yml
```

The file must use YAML syntax and have a `.yml` or `.yaml` extension.
---

# A Minimal Workflow Structure

```yaml
name: Playwright CI

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Example step
        run: echo "Hello from GitHub Actions"
```

This workflow has one job named `test`, executed on a GitHub-hosted Ubuntu runner.

---

# Step 1 — Check Out the Repository

A runner starts with a clean environment. It does not automatically contain your project files.

Use the checkout action to download the repository contents into the runner's workspace.

```yaml
- name: Check out repository
  uses: actions/checkout@v7
```

Without this step, commands such as `npm ci` will not find your project files.

## Step 2 — Set Up Node.js

The CI environment should use a Node.js version compatible with the project.

When the repository contains an `.nvmrc` file:

```yaml
- name: Set up Node.js
  uses: actions/setup-node@v7
  with:
    node-version-file: .nvmrc
```

The CI runtime should match the version used by students locally.

If the project does not use `.nvmrc`, specify a version that is compatible with its dependencies and local setup.
---

# Step 3 — Install Dependencies

Use `npm ci` in CI when the project has a committed `package-lock.json`.

```yaml
- name: Install dependencies
  run: npm ci
```

**Why `npm ci` instead of `npm install`?**

- Installs from the lockfile.
- Produces a more reproducible dependency installation.
- Fails when `package.json` and the lockfile are out of sync.
- Removes the existing `node_modules` directory before installing.

## Step 4 — Install Playwright Browsers

Installing the npm package does not necessarily mean the required browser binaries are available on the runner.

This command installs the browsers BookNest's Playwright configuration uses (Chromium and Firefox), together with their Linux dependencies:

```yaml
- name: Install Playwright browsers
  run: npx playwright install --with-deps chromium firefox
```

`--with-deps` also installs the required operating-system dependencies on supported Linux runners. BookNest doesn't configure a WebKit project.
---

# Step 5 — Run the Tests

Execute the same Playwright command that works locally:

```yaml
- name: Run Playwright tests
  run: npm test
```

Playwright starts the app automatically when `BASE_URL` is unset, then runs the `api`, `chrome`, and `firefox` projects.

The command returns an exit code:

- `0` — the test command completed successfully.
- Non-zero — the command failed, for example because one or more tests failed.

GitHub Actions uses the exit code to determine the step and job outcome.

---

# Put the First Workflow Together

Use [Stage 1](./01-playwright-ci.yml). Do not add matrix strategies, sharding, notifications, or deployment steps yet.

```yaml
name: Playwright CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Check out repository
        uses: actions/checkout@v7

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium firefox

      - name: Run Playwright tests
        run: npm test
```

This is enough to get the first test execution running.

---

# Trigger Your First CI Run

1. Edit `.github/workflows/playwright-ci.yml` from the **Code** tab in your training repository.
2. Paste [Stage 1](./01-playwright-ci.yml).
3. Use **Commit changes** to apply it to `main` if your training repository permits direct commits. Otherwise, open a pull request targeting `main`.
4. Select the **Actions** tab.
5. Open the **Playwright CI** workflow.
6. Select the latest run.

The workflow should start automatically after the push.

---

# Read the Workflow Run Page

The run page provides several useful views:

- **Summary:** overall status and run details.
- **Jobs:** jobs that ran and their status.
- **Steps:** individual operations inside a job.
- **Logs:** command output and error messages for each step.
- **Artifacts:** downloadable files uploaded by the workflow.

Start with the failed step rather than reading the entire log from the beginning.

## Understand the Run Status

- **Success:** all required steps completed successfully.
- **Failure:** a step or job returned a failure status.
- **Cancelled:** the run was stopped before completion.
- **Skipped:** a job or step did not run because of its conditions.
- **In progress:** the workflow is still executing.

A failed test step is not the same as a workflow configuration error. Learn to identify which layer failed.
---

# Common First-Run Problems

| Symptom | Possible cause |
|---|---|
| `npm ci` fails | Missing lockfile or lockfile mismatch |
| Playwright cannot launch a browser | Browser binaries or Linux dependencies are missing |
| Test command is not found | Playwright dependency or package script is missing |
| Tests cannot reach the application | Wrong URL, application not running, or network restriction |
| Works locally but fails in CI | Different OS, browser, timezone, viewport, or environment |

Read the first meaningful error and check which setup step ran immediately before it.

---

# Exercise 1 — Make the First Run Green

**Task:** Create and run the first Playwright workflow.

1. Add or edit `.github/workflows/playwright-ci.yml` using [Stage 1](./01-playwright-ci.yml).
2. Configure `push`, `pull_request`, and `workflow_dispatch` triggers.
3. Add checkout, Node.js setup, dependency installation, browser installation, and test execution.
4. Push the workflow to GitHub.
5. Open the Actions tab and inspect the run.

**Expected result:** A successful workflow run with the Playwright tests executed on a GitHub-hosted runner.

---

# 3. Artifacts and HTML Reports

A passing or failing status is useful, but a status alone does not explain what happened during the tests.

The next step is to preserve detailed output from the run so that developers and testers can inspect it after the runner has finished.

---

# What Is a Workflow Artifact?

An artifact is a file or directory uploaded from a workflow run and made available for later download.

Examples:

- Playwright HTML reports.
- Screenshots and videos.
- Trace files.
- Test logs and diagnostic output.
- Build packages or generated files.

Artifacts help preserve information after the temporary runner has been removed.

## Artifacts vs Cache

These concepts solve different problems.

| Artifact | Cache |
|---|---|
| Preserves output from a workflow run | Reuses files to speed up future runs |
| Downloaded to inspect or share results | Restored automatically when a cache key matches |
| Examples: HTML report, trace, screenshot | Examples: npm package download cache |
| Useful for debugging and reporting | Useful for reducing setup time |

**Do not use a dependency cache as a replacement for a test report.**
---

# What Is the Playwright HTML Reporter?

Playwright can generate an interactive HTML report containing:

- Passed, failed, skipped, and flaky test results.
- Test names, durations, and error messages.
- Browser and project information.
- Screenshots, videos, and trace links when configured and available.

The report makes test results easier to explore than raw terminal logs.

---

# Configure the HTML Reporter

Open [`playwright.config.ts`](../../playwright.config.ts). BookNest already configures the reporters; there is nothing to replace for this demo.

```typescript
reporter: isCI
  ? [['list'], ['html', { open: 'never' }], ['blob'], ['github']]
  : [['list'], ['html', { open: 'never' }]],
```

- `list` prints test progress and results in the CI log.
- `html` generates the interactive report in the default `playwright-report/` directory.
- `open: 'never'` prevents Playwright from trying to open a browser on the CI runner.

---

# Where Does Playwright Store Test Output?

A common project configuration uses two folders:

```text
playwright-project/
├── playwright-report/    # HTML report
└── test-results/         # Attachments and test output
```

The HTML report is intended for browsing the execution summary.

The `test-results/` directory can contain traces, screenshots, and videos. A passing run may have no diagnostic files to upload.

## Preserve Traces for Failed Tests

A trace helps investigate what happened during a test. BookNest already uses these settings:

```typescript
use: {
  baseURL: BASE_URL,
  trace: 'retain-on-failure',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
},
```

The trace can include:

- Browser actions and navigation history.
- DOM snapshots.
- Network activity.
- Console output and screenshots.

**Important:** Traces and reports may contain sensitive application data. Upload them only to a trusted location.
---

# Upload an HTML Report to GitHub

Use [Stage 2](./02-playwright-artifacts.yml), which adds the official upload-artifact action after the test step.

```yaml
- name: Upload Playwright report
  uses: actions/upload-artifact@v7
  if: ${{ !cancelled() }}
  with:
    name: playwright-report
    path: playwright-report/
    retention-days: 7
    if-no-files-found: warn
```

- `name` is the artifact name shown in GitHub.
- `path` identifies the folder to upload.
- `retention-days` controls how long the artifact is retained.
- `if-no-files-found: warn` warns when the expected folder does not exist.

## Why Upload Even When Tests Fail?

A failed test run is often the run we most need to investigate.

By default, steps normally run only when previous steps succeed. The condition below allows the upload step to run after a failure, while still skipping it when the run has been cancelled:

```yaml
if: ${{ !cancelled() }}
```

This helps preserve reports from failing test executions.

Do not use `continue-on-error: true` on the test step just to make the pipeline look green. The report should be uploaded while the test failure remains visible.
---

# Upload Diagnostic Test Output Too

The HTML report is not always enough. Upload the test output directory as a separate artifact:

```yaml
- name: Upload Playwright test output
  uses: actions/upload-artifact@v7
  if: ${{ !cancelled() }}
  with:
    name: playwright-test-results
    path: test-results/
    retention-days: 7
    if-no-files-found: warn
```

This is useful when a failed test produced a trace or screenshot in `test-results/`.

BookNest uses Playwright's default `outputDir`, `test-results/`. If there are no diagnostic files, GitHub logs a warning rather than creating an empty artifact.

## Where Can You Find the Artifact?

After the workflow finishes:

1. Open the workflow run in GitHub Actions.
2. Open the run summary.
3. Find the **Artifacts** section.
4. Select `playwright-report` or `playwright-test-results`.
5. Download the ZIP file.

The artifact is attached to that workflow run. It is not automatically committed to the Git repository.
---

# Open a Downloaded HTML Report

1. Download the `playwright-report` artifact.
2. From your local BookNest clone (after `npm ci`), pass the path to the downloaded ZIP:

```bash
npm run report -- /path/to/playwright-report.zip
```

Playwright starts a local web server and opens the HTML report in your browser. You can also extract the ZIP and pass the path to the directory containing `index.html`.

Opening `index.html` directly as a file may not work as expected because the report should be served through a web server.

---

# Artifact Retention and Storage

Artifacts are not intended to be stored forever.

- Choose a retention period that matches the team's debugging and reporting needs.
- Keep reports and traces only as long as they are useful.
- Avoid uploading large folders that are not needed for diagnosis.
- Check the repository's artifact retention and storage settings.

For this training repository, **7 days** is a reasonable starting point. GitHub's maximum retention setting and included storage depend on the repository and account configuration.

## Be Careful What You Upload

A report or trace may expose:

- Usernames and email addresses.
- Access tokens or session information.
- Internal URLs and request payloads.
- Personal or test data.
- Screenshots of application content.

Before uploading an artifact, ask: **Would it be safe for everyone with access to this repository to download it?**

Use synthetic data in the training project and never include real production credentials.
---

# Exercise 2 — Publish and Inspect a Report

**Task:** Make the test report available from GitHub Actions.

1. Find the existing HTML reporter with `open: 'never'`.
2. Find the existing `trace: 'retain-on-failure'` setting.
3. Replace your workflow with [Stage 2](./02-playwright-artifacts.yml) to add upload steps for `playwright-report/` and `test-results/`.
4. Use `if: ${{ !cancelled() }}` for the upload steps.
5. Run the workflow and download the report artifact.
6. Open it with `npm run report -- /path/to/playwright-report.zip`.

**Expected result:** Students can inspect the HTML report without accessing the temporary CI runner.

---

# 4. Environment Variables and Secrets

A test suite often needs to know which application environment to test and which test account to use.

The pipeline should provide these values without hardcoding configuration into the test scripts or exposing credentials in the repository.

---

# What Is an Environment Variable?

An environment variable is a named value made available to a running process.

Examples:

- `PORT` — port for BookNest's locally started server.
- `BASE_URL` — URL of an already running BookNest instance.
- `CI` — indicates that the tests run in a CI environment.
- `DEMO_TEST_PASSWORD` — dummy value for the secret exercise; not used by the tests.

Environment variables allow the same test code to run against different environments.

## Why Use Environment Variables in Tests?

Instead of hardcoding a host in each test, use relative URLs:

```typescript
await page.goto('/');
```

Playwright resolves relative URLs against `baseURL` in the project configuration. In this demo, BookNest runs on the runner itself. Set `BASE_URL` only when intentionally testing an already running BookNest instance.
---

# Environment Variables in GitHub Actions

GitHub Actions supports environment variables at different scopes:

- **Workflow level:** available to all jobs and steps in the workflow.
- **Job level:** available to all steps in one job.
- **Step level:** available only to one step.

```yaml
env:
  COURSE: ci-cd-qa

jobs:
  e2e:
    runs-on: ubuntu-latest
    env:
      TRAINING_APP: BookNest
    steps:
      - name: Show demo context
        env:
          DEMO_PHASE: configuration
        run: printf '%s / %s / %s\n' "$COURSE" "$TRAINING_APP" "$DEMO_PHASE"
```

This snippet illustrates scope only. In the actual workflow, GitHub Actions already sets `CI=true`, and `PORT` is scoped to the test step.

## Workflow, Job, or Step Scope?

| Scope | Use it when... |
|---|---|
| Workflow | Many jobs need the same non-sensitive setting |
| Job | Steps in one job need the same setting |
| Step | A value is needed by only one command |

A smaller scope reduces accidental exposure and makes the workflow easier to understand.
---

# GitHub Variables vs GitHub Secrets

Use the right storage for the type of value.

| Variables | Secrets |
|---|---|
| Non-sensitive configuration | Sensitive information |
| Application base URL | Passwords and access tokens |
| Feature flags | API keys |
| Environment name | Private credentials |
| Referenced with `vars.NAME` | Referenced with `secrets.NAME` |

A base URL is usually a variable, not a secret. A password must be a secret.

## Create a Repository Variable

On GitHub:

1. Open the repository.
2. Select **Settings**.
3. Open **Secrets and variables → Actions**.
4. Select the **Variables** tab.
5. Select **New repository variable**.
6. Add a name and value.

For the exercise, create:

```text
Name: TEST_PROJECT
Value: chrome
```

The value selects the `chrome` project, which runs the Chromium UI tests. The `api` and `firefox` projects are not run.
---

# Read a Repository Variable in a Workflow

Use the `vars` context to read a GitHub Actions variable.

```yaml
- name: Run Playwright tests
  env:
    TEST_PROJECT: ${{ vars.TEST_PROJECT }}
  run: |
    if [ -n "$TEST_PROJECT" ]; then
      printf 'Running Playwright project: %s\n' "$TEST_PROJECT"
      npm test -- --project="$TEST_PROJECT"
    else
      echo 'TEST_PROJECT is not set; running all Playwright projects.'
      npm test
    fi
```

GitHub reads `vars.TEST_PROJECT` and passes it to the test step as `TEST_PROJECT`. If the variable is missing or empty, the test step runs all projects. The separate manual demo step requires the variable so students can verify that the value comes from repository settings.

## Find the Available Playwright Projects

[`playwright.config.ts`](../../playwright.config.ts) defines three project names: `api`, `chrome`, and `firefox`. The workflow passes the selected name via `--project`; it doesn't change the Playwright configuration.

BookNest still starts automatically because `BASE_URL` is unset.
---

# What Is a GitHub Actions Secret?

A secret is a value stored securely in GitHub and made available to an authorized workflow when configured.

Typical examples include:

- Test account passwords.
- API tokens.
- Private service credentials.
- Deployment credentials.

Secrets should not be stored in source code, committed `.env` files, or plain-text workflow values.

## Create a Repository Secret

On GitHub:

1. Open the repository.
2. Select **Settings**.
3. Open **Secrets and variables → Actions**.
4. Select the **Secrets** tab.
5. Select **New repository secret**.
6. Enter the secret name and value.

For the training exercise, use a clearly fake value:

```text
Name: DEMO_TEST_PASSWORD
Value: this-is-only-a-training-placeholder
```

Never use a real password or a credential that grants access to a real system.
---

# Pass a Secret to a Workflow Step

Use the `secrets` context and expose the value only to the step that needs it.

```yaml
- name: Print repository variable and secret
  if: ${{ github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main' }}
  env:
    TEST_PROJECT: ${{ vars.TEST_PROJECT }}
    DEMO_TEST_PASSWORD: ${{ secrets.DEMO_TEST_PASSWORD }}
  run: |
    if [ -z "$TEST_PROJECT" ]; then
      echo "::error::Set the TEST_PROJECT repository variable before running this demo."
      exit 1
    fi
    if [ -z "$DEMO_TEST_PASSWORD" ]; then
      echo "::error::Set the DEMO_TEST_PASSWORD repository secret before running this demo."
      exit 1
    fi
    echo "TEST_PROJECT (variable): $TEST_PROJECT"
    echo "DEMO_TEST_PASSWORD (secret): $DEMO_TEST_PASSWORD"
    echo "Secret length: ${#DEMO_TEST_PASSWORD} characters (proves it exists without revealing it)"
```

The step only runs on a manual run of `main`. It deliberately prints both values so students can compare them: the variable appears in plain text, and GitHub replaces the secret with `***`. This works only because the secret is a throwaway training value. In a real pipeline, never print a secret: masking matches only the exact value, so a transformed value (for example, base64-encoded or split) can still leak.

---

# How Test Code Would Read a Secret

If a test needs a credential, pass it to the test step as an environment variable and read it through `process.env` in Node.js. Validate that the value is present without logging it.

BookNest tests use synthetic demo accounts and don't need GitHub secrets. This lecture passes the dummy value only to the presence-check step, not to Playwright or its reports.

---

# Important Secret-Safety Rules

- Never print a secret to the workflow log.
- Never hardcode credentials in source code.
- Do not commit `.env` files containing real values.
- Give secrets only to the steps that need them.
- Do not assume log masking makes it safe to expose a secret.
- Treat uploaded reports and traces as potentially sensitive.
- Review third-party actions before allowing them to access sensitive values.

**A secret is only useful when the workflow and the code that receives it are trusted.**

## Secrets and Pull Requests from Forks

GitHub does not pass repository secrets to workflows triggered by pull requests from forked repositories, with the exception of the restricted `GITHUB_TOKEN`.

Why?

A pull request can contain code that executes during the workflow. Automatically exposing repository credentials to untrusted code would create a security risk.

For this course:

- Use the local BookNest app for tests that do not need GitHub secrets.
- Use dummy credentials for the secret-management exercise.
- Do not try to bypass fork protections by switching to `pull_request_target` for untrusted code.
---

# The Difference Between Secrets and Variables in YAML

```yaml
TEST_PROJECT: ${{ vars.TEST_PROJECT }}
DEMO_TEST_PASSWORD: ${{ secrets.DEMO_TEST_PASSWORD }}
```

- `vars.TEST_PROJECT` tells the test step which Playwright project to run.
- `secrets.DEMO_TEST_PASSWORD` supplies the dummy value to a separate manual-only step.
- `process.env` is how Node.js code reads values made available to its process.

---

# A Note About the GITHUB_ENV File

A step can create or update an environment variable for subsequent steps by writing to `$GITHUB_ENV`.

```yaml
- name: Prepare run label
  run: echo "RUN_LABEL=ci-${GITHUB_RUN_NUMBER}" >> "$GITHUB_ENV"

- name: Use run label
  run: echo "Starting $RUN_LABEL"
```

The new variable is available to later steps in the same job—not to the step that wrote it.

Use this only when a value needs to be calculated during a workflow run. Static configuration is usually clearer in the workflow's `env` section or GitHub variables.

## Debug Configuration Without Revealing Secrets

If a setting is required and has no default, fail with its name rather than dumping the environment. For example, a workflow that requires an already running test deployment could check `BASE_URL`:

```yaml
- name: Check required configuration
  run: |
    test -n "$BASE_URL" || {
      echo "BASE_URL is not configured"
      exit 1
    }
```

For secrets, check presence (`test -n`) or length instead of the value. [Stage 3](./03-playwright-configuration.yml) prints a throwaway secret only to show masking; never print a real secret as a debugging technique.
---

# Exercise 3 — Configure the Test Environment

**Task:** Make the Playwright project configurable without changing the test source for every environment.

1. Create a repository variable named `TEST_PROJECT` with the value `chrome`.
2. Locate the `vars.TEST_PROJECT` expression in [Stage 3](./03-playwright-configuration.yml).
3. Follow `TEST_PROJECT` to the `--project` option and find the corresponding project definition in `playwright.config.ts`.
4. Create a dummy repository secret named `DEMO_TEST_PASSWORD`.
5. Apply Stage 3 to `main`, then run manually from the Actions tab with `main` selected.
6. Confirm the run shows only `chrome` tests and GitHub masks the throwaway secret in the log.

**Expected result:** The test configuration comes from GitHub, and the secret is not stored in the repository code.

---

# 5. Practical Demonstration

The demonstration combines all three topics into one working workflow. Use the same repository and Playwright project from the previous lecture.

---

# Practical Demo — Target Result

At the end of the demonstration, the repository should contain:

```text
CI_CD_QA_Automation_2026/
├── .github/
│   └── workflows/
│       └── playwright-ci.yml
├── libs/booknest/
├── e2e/tests/
├── playwright.config.ts
├── package.json
├── package-lock.json
└── .nvmrc
```

The workflow should:

- Start on push, pull request, or manual dispatch.
- Install Node.js, npm dependencies, Chromium, and Firefox.
- Execute the Playwright test suite.
- Upload the HTML report and test output.
- Use a repository variable to select a Playwright project and check a dummy secret in a manual run.

---

# Practical Demo — Step 1: Configure Playwright

Open [`playwright.config.ts`](../../playwright.config.ts) and point out the existing HTML reporter, failure attachments, and `webServer` that starts BookNest. Leave the configuration unchanged. Don't set `BASE_URL` for the live demo.

---

# Practical Demo — Step 2: Create the Workflow

In GitHub's **Code** tab, open `.github/workflows/playwright-ci.yml` and select **Edit this file**. Paste [Stage 1](./01-playwright-ci.yml) into the editor. Before committing, point out the name, triggers, and permissions:

```yaml
name: Playwright CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
```

Confirm that `main` matches the repository's default branch.

---

# Practical Demo — Step 3: Add the Job and Setup Steps

Read the job and setup steps in [Stage 1](./01-playwright-ci.yml):

```yaml
jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Check out repository
        uses: actions/checkout@v7

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium firefox
```

This prepares the runner. No repository variables or secrets are needed for the first run.

---

# Practical Demo — Step 4: Trigger the First Run

Use **Commit changes** to apply Stage 1. In a training repository that allows direct commits to `main`, the commit triggers a run. With a protected `main`, commit to a demo branch and open a pull request targeting `main`.

Open **Actions → Playwright CI → latest run**. Ask students to predict which step runs next. Check the Node.js version, browser installation, and test summary. A green run at this stage will not have uploaded artifacts yet.

---

# Practical Demo — Step 5: Add Artifact Uploads

Replace the contents of the same workflow file with [Stage 2](./02-playwright-artifacts.yml) and commit the change in the GitHub editor. Show what changed after `npm test`:

```yaml
      - name: Run Playwright tests
        run: npm test

      - name: Upload HTML report
        uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
          if-no-files-found: warn

      - name: Upload test output
        uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: playwright-test-results
          path: test-results/
          retention-days: 7
          if-no-files-found: warn
```

Keep the test step's failure visible. The artifact steps should still run after a test failure.

---

# Practical Demo — Step 6: Inspect the Successful Run

Check the following:

- Was the expected Node.js version installed?
- Did `npm ci` complete successfully?
- Were the browsers required by the Playwright configuration installed?
- Did Playwright discover the expected tests?
- Did the tests pass?
- Was the HTML report uploaded?

A successful Stage 2 run should be green and show `playwright-report` in the run summary. A passing run may have no `playwright-test-results` archive.

## Practical Demo — Step 7: Prove That Reports Survive Test Failure

On a demo branch containing Stage 2, edit [the catalog spec](../../e2e/tests/ui/catalog.spec.ts) in GitHub. In test `B1`, temporarily change the assertion from `'2 books found'` to `'999 books found'`. Open or update a pull request targeting `main` to trigger CI. Don't merge the intentionally failing change.

Observe:

1. The Playwright test step fails.
2. The workflow run is marked as failed.
3. The upload steps still execute because of `if: ${{ !cancelled() }}`.
4. The HTML report and diagnostic output are available for download.

Restore `'2 books found'` on the demo branch and confirm the pull request run is green again.
---

# Practical Demo — Step 8: Download and Inspect the Report

Download the `playwright-report` artifact from the failed run.

Inspect:

- Which test failed?
- What was expected and what was received?
- Is there a stack trace?
- Is a screenshot or trace attached?
- Can you reproduce the same failure locally?

This demonstrates why a failing pipeline should still preserve diagnostic output.

---

# Practical Demo — Step 9: Add the Repository Variable and Dummy Secret

On GitHub, open **Settings → Secrets and variables → Actions**. Under **Variables**, create `TEST_PROJECT` with the value `chrome`. Under **Secrets**, create `DEMO_TEST_PASSWORD` with a fake training value. You need repository settings access for this step.

Replace the active workflow with [Stage 3](./03-playwright-configuration.yml). The test step passes `TEST_PROJECT` to Playwright; the dummy secret goes to a different step.

---

# Practical Demo — Step 10: Run the Configuration Demo Manually

Once Stage 3 is on `main`, open **Actions → Playwright CI → Run workflow**, select `main`, and start the run. The test log should show `Running Playwright project: chrome` followed by the Chromium UI tests. Expand **Print repository variable and secret** to see:

```text
TEST_PROJECT (variable): chrome
DEMO_TEST_PASSWORD (secret): ***
Secret length: 14 characters (proves it exists without revealing it)
```

The echo command contained the real secret, but GitHub masked it in the log. The length shown matches `Lecture2-Demo!`; yours depends on the value you saved. Remove the demo secret after the lecture.

In push and pull request runs that step is skipped.

---

# Final Workflow — What Students Should Have

At the end of the lecture, each student should have:

- A GitHub Actions workflow that runs Playwright.
- A successful workflow run visible in GitHub Actions.
- A Playwright HTML report uploaded as an artifact.
- Test output available for failure investigation.
- A repository variable that selects a Playwright project.
- A dummy secret passed safely to a workflow step.

This is the foundation for the parallel execution and test-sharding topics in Lecture 3.

---

# AI-Assisted Workflow Review

Use ChatGPT or Claude to review the workflow, not to blindly generate a configuration.

Example prompt:

```text
Act as a senior QA automation and CI/CD engineer.

Review this GitHub Actions workflow for a Playwright TypeScript project.

Check:
- Whether the setup steps are in the correct order.
- Whether the Node.js version matches the project configuration.
- Whether browser installation matches the Playwright projects.
- Whether the HTML report is uploaded after both passing and failing tests.
- Whether environment variables and secrets are used safely.
- Whether any unnecessary permissions or steps exist.

Explain each issue and suggest the smallest safe change.
Do not invent repository settings or credentials.

[Paste the workflow here]
```

Students should validate the suggestions against the official documentation and test the changes themselves.

---

# Review Questions

1. What is the difference between a workflow run, a job, and a step?
2. Why should CI use `npm ci` when a lockfile is committed?
3. Why do we install Playwright browser binaries on the runner?
4. What is the difference between a GitHub artifact and a cache?
5. Why should the HTML report upload step run after test failures?
6. When should you use a repository variable instead of a secret?
7. Why are repository secrets not passed to workflows triggered by fork pull requests?

---

# Homework — Make Your Pipeline More Useful

Before Lecture 3:

- Make sure your workflow runs successfully from a push.
- Confirm that the HTML report is uploaded and can be opened locally.
- Change `TEST_PROJECT` from `chrome` to `firefox` and confirm only Firefox tests run, without editing the workflow.
- Add one more test and observe how the report changes.
- Make one test fail intentionally, confirm the report is still uploaded, and then revert the failure.

**Optional:** Add an npm dependency cache using `actions/setup-node` and compare the dependency installation time across runs. We will discuss pipeline performance and parallel execution in the next lecture.

---

# Key Takeaways

- GitHub Actions runs tests in a clean runner environment.
- A workflow automates the same setup and test commands used locally.
- Artifacts preserve reports and diagnostic output after a run ends.
- The HTML report helps people investigate test outcomes.
- Environment variables keep configuration outside the test code.
- Secrets protect sensitive values, but they must still be handled carefully.

**A useful CI pipeline does more than run tests: it makes their results accessible and actionable.**

---

# Official References

- [Playwright — Setting up CI](https://playwright.dev/docs/ci-intro)
- [Playwright — Continuous Integration](https://playwright.dev/docs/ci)
- [Playwright — HTML Reporter](https://playwright.dev/docs/test-reporters)
- [Playwright — Trace Viewer](https://playwright.dev/docs/trace-viewer)
- [GitHub Actions — Workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)
- [GitHub Actions — Using secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
- [GitHub Actions — Store and share data with workflow artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/store-and-share-data)
- [actions/checkout](https://github.com/actions/checkout)
- [actions/setup-node](https://github.com/actions/setup-node)
- [actions/upload-artifact](https://github.com/actions/upload-artifact)

**Action versions used in the examples:** `actions/checkout@v7`, `actions/setup-node@v7`, and `actions/upload-artifact@v7`. Check the official repositories before teaching the session, as action versions and platform limits can change.
