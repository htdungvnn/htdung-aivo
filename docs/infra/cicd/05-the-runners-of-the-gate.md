# The runners of the gate

This document is the guideline of the runners. It explains where the jobs of
the gate run, how to choose the machine, how to set up the self-hosted Mac and
the self-hosted Windows computer, and how to recover when the runner is not
available.

## Contents

### [Part 5 — 14. The runners of the gate](05-the-runners-of-the-gate.md)

- [14. The runners of the gate](05-the-runners-of-the-gate.md#14-the-runners-of-the-gate)
- [15. Choosing the runner](05-the-runners-of-the-gate.md#15-choosing-the-runner)
- [16. Setting up the self-hosted Mac](05-the-runners-of-the-gate.md#16-setting-up-the-self-hosted-mac)
- [17. Setting up the self-hosted Windows computer](05-the-runners-of-the-gate.md#17-setting-up-the-self-hosted-windows-computer)
- [18. Maintaining the self-hosted runners](05-the-runners-of-the-gate.md#18-maintaining-the-self-hosted-runners)
- [19. Troubleshooting the runner](05-the-runners-of-the-gate.md#19-troubleshooting-the-runner)

## 14. The runners of the gate

The gate of AIVO runs on three kinds of machines.

| Runner         | Labels                                        | What it is                                                   |
| -------------- | --------------------------------------------- | ------------------------------------------------------------ |
| The self-hosted Mac | `self-hosted`, `macOS`, `ARM64`, `aivo`  | The Mac of the developer, registered for this repository only. |
| The self-hosted Windows computer | `self-hosted`, `Windows`, `X64`, `aivo` | The Windows computer of the developer, registered for this repository only. |
| The runner of GitHub | `ubuntu-latest`                          | A hosted runner of the plan of GitHub.                        |

The automatic mode is the default, and it prefers the self-hosted machines:
the run only pays the hosted minutes when neither machine is online and
idle. A self-hosted runner does not consume the hosted minutes of the plan,
so the gate keeps running when the spending limit of the account is
reached.

The hosted runner is the fallback. It is a clean machine for every job, so it
is slower, and it costs the minutes of the plan.

The three are not mixed inside one run. Every job of a run uses the same
machine, so the log of a run is never split between two environments.

## 15. Choosing the runner

Every workflow holds one small job that decides where the run goes:

```yaml
runner:
  name: Detect the runner
  runs-on: ubuntu-latest
  outputs:
    runner: ${{ steps.detect.outputs.runner }}
    labels: ${{ steps.detect.outputs.labels }}
  steps:
    - name: Select the runner
      id: detect
      uses: ./.github/actions/detect-runner
      with:
        runner-input: ${{ inputs.runner || '' }}
        runner-variable: ${{ vars.AIVO_RUNNER || '' }}
        runner-token: ${{ secrets.AIVO_RUNNER_TOKEN || '' }}
```

The job runs on the hosted Ubuntu on every run, also when the choice is made
by hand, because every other job of the run reads its two outputs. The policy
of the choice lives in one place, the action
[`.github/actions/detect-runner`](../../../.github/actions/detect-runner/action.yml),
and the other jobs consume the decision:

```yaml
# The labels of the machine that the detection picked.
runs-on: ${{ fromJSON(needs.runner.outputs.labels) }}

# The same decision, for the setup actions.
- name: Set up the workspace
  uses: ./.github/actions/setup-workspace
  with:
    runner: ${{ needs.runner.outputs.runner }}
```

The mode is resolved in this order:

| Order | Source                                  | Applies to                                    |
| ----- | --------------------------------------- | --------------------------------------------- |
| 1     | The input `runner` of a manual dispatch | A run started by hand from the Actions tab.    |
| 2     | The repository variable `AIVO_RUNNER`   | An automatic run, so a push and a pull request. |
| 3     | `auto`                                  | The default: the available runners are detected. |

### The automatic mode

`auto` needs no configuration. The action reads the registered runners of
the repository through the REST API of GitHub:

```text
GET /repos/{owner}/{repo}/actions/runners
```

A runner can take the jobs when all three checks hold:

| Check  | The value of the API   | Why                                                             |
| ------ | ---------------------- | --------------------------------------------------------------- |
| Online | `status` is `online`   | A machine that is off cannot take the job.                      |
| Idle   | `busy` is `false`      | A runner executes one job at a time.                            |
| Labels | the labels of the runner cover the labels of the job | GitHub dispatches a job to a runner whose labels cover the labels of `runs-on`. |

The comparison of the labels is case-insensitive, like the matching of
GitHub. The endpoint of the repository lists the runners that are registered
for it, so a runner that the answer holds is a runner that the repository
can use. A runner that is registered for the organization and only shared
with the repository through a runner group is not in the answer.

The first idle machine in this priority wins:

| Priority | Machine                          | Labels                                        |
| -------- | -------------------------------- | --------------------------------------------- |
| 1        | The self-hosted Windows computer | `self-hosted`, `Windows`, `X64`, `aivo`       |
| 2        | The self-hosted Mac              | `self-hosted`, `macOS`, `ARM64`, `aivo`       |
| 3        | The hosted runners of GitHub     | `ubuntu-latest`                               |

### The fallbacks of the automatic mode

Every path that does not prove an idle self-hosted runner ends at the hosted
runner. The hosted runner is slower and costs the minutes of the plan, but it
is never wrong:

| Situation                                        | Result                                    |
| ------------------------------------------------ | ----------------------------------------- |
| The API call fails                               | The hosted runner.                        |
| The answer of the API is incomplete              | The hosted runner.                        |
| The repository has no registered runner          | The hosted runner.                        |
| Both machines are offline or busy                | The hosted runner.                        |
| The pull request comes from a fork               | The hosted runner, never the self-hosted machines. |
| The pull request was opened by a bot, so `dependabot[bot]` | The hosted runner, never the self-hosted machines. |

The summary of the `Detect the runner` job holds the table of the runners
that the API reported and the sentence that explains the decision.

### The token of the detection

The endpoint of the runners needs the read access of an administrator of the
repository, and the token of the workflow does not carry it. The action
therefore reads an optional repository secret:

```text
AIVO_RUNNER_TOKEN   a token with read access to the runners of the repository
```

A fine-grained personal access token with the repository permission
**Administration: Read-only** and access to this repository is enough. When
the secret is empty, the action calls the API with the token of the
workflow, and a failure of the call falls back to the hosted runner.

The token is used on the hosted runner only, inside the job that calls the
API. It never reaches the self-hosted machines, and a pull request from a
fork never sees it, because a fork carries no secrets.

### The security of the self-hosted runners

A self-hosted runner keeps the credentials and the caches of the repository
on its disk between the jobs. Code of an untrusted pull request must never
run on it, so the automatic mode sends two kinds of pull requests to the
hosted runner: a pull request from a fork, and a pull request that a bot
opened, whose actor ends in `[bot]`, so `dependabot[bot]` and its updates.

The explicit modes are the decision of an operator. The input of a manual
dispatch only exists for a person who can start a workflow, and a workflow
can only be changed by a person with write access, but the risk is real:
`macos` and `windows` run the pull request on the machines of the developer.
While the untrusted pull requests of a repository are reviewed, set the
repository variable `AIVO_RUNNER` to `github-hosted`, and pick the
self-hosted machine by hand when a run needs it.

### For a manual run

Open the **Actions** tab, pick the workflow, click **Run workflow** and choose
the runner in the **Where the jobs run** field.

| Choice          | Result                                                  |
| --------------- | ------------------------------------------------------- |
| Leave it empty  | The repository variable decides, and the detection when that variable is empty too. |
| `auto`          | The detection of the available runners.                 |
| `macos`         | The self-hosted Mac of the developer, no detection.     |
| `windows`       | The self-hosted Windows computer of the developer, no detection. |
| `github-hosted` | The hosted runners of GitHub, no detection.             |

An explicit choice is preserved: the value wins over the detection, so an
operator who picks a machine always gets that machine, even when it is busy.
A value that is none of the five lands on the hosted runner.

### For the automatic runs

A push and a pull request carry no input, so the repository variable decides.
Set it in **Settings → Secrets and variables → Actions → Variables**.

```bash
# Move every automatic run to the hosted runners of GitHub.
gh variable set AIVO_RUNNER --body "github-hosted"

# Move every automatic run to the self-hosted Windows computer.
gh variable set AIVO_RUNNER --body "windows"

# Pin the automatic runs to the self-hosted Mac.
gh variable set AIVO_RUNNER --body "macos"

# Go back to the detection of the available runners.
gh variable delete AIVO_RUNNER
```

The value `auto` is equivalent to no variable at all.

### The input carries no default

This is deliberate. A default of `macos` would never be empty, so it would
always shadow the repository variable, and the variable could never move an
automatic run anywhere.

### The race of the availability

The detection measures the availability, and GitHub dispatches the jobs
afterwards. A job that is already queued is **never reassigned** to another
runner. When the machine turns busy in between, the jobs wait for it in the
queue, however long that takes, instead of moving to the other machine or to
the hosted runner.

Two runs that run the detection at the same time can both see the same idle
machine and both queue for it. The first takes it, and the second waits.

There is no remedy inside GitHub Actions, so the limit is documented instead
of hidden:

- The summary of the `Detect the runner` job carries the note on every run
  that picked a self-hosted machine.
- When the machines are chronically busy, set the repository variable
  `AIVO_RUNNER` to `github-hosted`, or pick the runner by hand.
- The concurrency groups of the workflows already keep the parallel runs
  low: one run per pull request and one release at a time.

### The array is the only form that works

`fromJSON` builds the array of the labels. A single string with commas in it
is read as one label:

```yaml
# Wrong. The runner looks for a label that contains commas.
runs-on: "self-hosted,macOS,ARM64,aivo"

# Right. The runner looks for the four labels.
runs-on: ${{ fromJSON('["self-hosted","macOS","ARM64","aivo"]') }}
```

The array is written by the detection job, and no job writes it twice.

## 16. Setting up the self-hosted Mac

The runner lives outside the repository, at `~/aivo-runner`, so the clone of
the repository stays clean.

### Install the runner

Download the archive for the platform and extract it:

```bash
mkdir -p ~/aivo-runner && cd ~/aivo-runner
curl -sSfLO https://github.com/actions/runner/releases/download/v2.338.2/actions-runner-osx-arm64-2.338.2.tar.gz
tar -xzf actions-runner-osx-arm64-2.338.2.tar.gz
```

### Register it for the repository

The registration token is valid for one hour:

```bash
token=$(gh api repos/htdungvnn/htdung-aivo/actions/runners/registration-token \
  --jq .token)

cd ~/aivo-runner
./config.sh --unattended \
  --url https://github.com/htdungvnn/htdung-aivo \
  --token "$token" \
  --name aivo-mac-arm64 \
  --labels aivo \
  --work _work
```

The labels of the runner are `self-hosted`, `macOS`, `ARM64` and `aivo`. The
first three come from the runner itself, and `aivo` is the label of the
repository.

### Start it as a service

The runner must survive a reboot and it must never sleep in the middle of a
job. The `launchd` agent does both: `KeepAlive` restarts it, and
`caffeinate` keeps the Mac awake.

Create `~/Library/LaunchAgents/com.aivo.actions.runner.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.aivo.actions.runner</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/caffeinate</string>
    <string>-s</string>
    <string>-i</string>
    <string>/Users/htdung/aivo-runner/run.sh</string>
  </array>
  <key>WorkingDirectory</key>
  <string>/Users/htdung/aivo-runner</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/Users/htdung/bin:/Users/htdung/.local/bin:/Users/htdung/.nvm/versions/node/v24.22.1/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>HOME</key>
    <string>/Users/htdung</string>
    <key>LANG</key>
    <string>en_US.UTF-8</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>/Users/htdung/aivo-runner/runner.out.log</string>
  <key>StandardErrorPath</key>
  <string>/Users/htdung/aivo-runner/runner.err.log</string>
</dict>
</plist>
```

The `PATH` is set explicitly, because the runner does not read the profile of
the shell. It must contain:

| Path                                          | Why                                          |
| --------------------------------------------- | -------------------------------------------- |
| `/Users/htdung/bin`                            | The pnpm of the repository.                   |
| `/Users/htdung/.local/bin`                     | The `gh` of the release workflow.             |
| `/Users/htdung/.nvm/versions/node/v24.22.1/bin` | The Node.js of the repository.               |

Then load it:

```bash
launchctl load ~/Library/LaunchAgents/com.aivo.actions.runner.plist
```

The log shows the state of the runner:

```bash
tail -f ~/aivo-runner/runner.out.log
```

```text
Connected to GitHub
Listening for Jobs
```

## 17. Setting up the self-hosted Windows computer

The Windows computer is a second self-hosted machine. It exists so the gate
can run on a computer that is not the Mac, and so a developer without an
Apple machine can still contribute to AIVO.

### Install the runner

The runner lives outside the repository, at `C:\aivo-runner`, so the clone of
the repository stays clean. Download the archive for the platform and extract
it in PowerShell:

```powershell
New-Item -ItemType Directory -Force -Path C:\aivo-runner
Set-Location C:\aivo-runner
Invoke-WebRequest -Uri https://github.com/actions/runner/releases/download/v2.338.2/actions-runner-win-x64-2.338.2.zip -OutFile runner.zip
Expand-Archive -Path runner.zip -DestinationPath C:\aivo-runner
Remove-Item runner.zip
```

### Register it for the repository

The registration token is valid for one hour:

```powershell
$token = gh api repos/htdungvnn/htdung-aivo/actions/runners/registration-token --jq .token

Set-Location C:\aivo-runner
.\config.cmd --unattended `
  --url https://github.com/htdungvnn/htdung-aivo `
  --token $token `
  --name aivo-win-x64 `
  --labels aivo `
  --work _work
```

The labels of the runner are `self-hosted`, `Windows`, `X64` and `aivo`. The
first three come from the runner itself, and `aivo` is the label of the
repository.

### Start it as a service

The runner must survive a reboot and it must never sleep in the middle of a
job. The Task Scheduler does both: it restarts the runner when it fails, and
the power plan of the machine keeps it awake.

```powershell
Set-Location C:\aivo-runner
.\run.cmd --once     # verifies that the runner starts

$action = New-ScheduledTaskAction -Execute 'C:\aivo-runner\run.cmd' -WorkingDirectory 'C:\aivo-runner'
$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero)
Register-ScheduledTask -TaskName 'AIVO Actions Runner' -Action $action -Trigger $trigger -Settings $settings -User 'SYSTEM' -RunLevel Highest
Start-ScheduledTask -TaskName 'AIVO Actions Runner'
```

The log shows the state of the runner:

```powershell
Get-Content C:\aivo-runner\_diag\*.log -Tail 20
```

```text
Connected to GitHub
Listening for Jobs
```

### The prerequisites of the Windows runner

The machine needs the following, and the versions are the ones of
[the runtime note](02-runtime-and-dependency-versions.md):

| Tool    | Version | Why                                                        |
| ------- | ------- | ---------------------------------------------------------- |
| Git for Windows | Any recent | The `bash` of Git for Windows runs every step of the gate. It is the only shell the gate uses. |
| Node.js | 24 | The scripts of the gate and the tools of the workspaces.   |
| pnpm    | The pinned version of `package.json` | `corepack enable` puts it on the `PATH`. |
| Wrangler | The version of `apps/api` | The gate applies the migrations and the seed with it. |

The machine must not sleep and it must be reachable by GitHub. A machine that
sleeps in the middle of a job breaks the connection to the server.

### The tools that the machine does not have

Two command line tools of the gate are not part of a fresh Windows machine:

| Tool | Used by                                       |
| ---- | --------------------------------------------- |
| `jq` | The gate reads the JSON of Wrangler and of the Cloudflare CLI with it. |
| `gh` | The release workflow creates the GitHub release with it. |

They are installed by the action
[`.github/actions/setup-runner-tools`](../../../.github/actions/setup-runner-tools/action.yml),
which downloads them, verifies them against the checksum that the release
publishes and puts them on the `PATH` of the job. The action only runs on the
Windows runner, so the Mac and the hosted runner keep the tools they already
have.

### The line endings of the checkout

The gate compares the content of the files byte for byte, and a Windows
checkout holds CRLF where the committed blob holds LF. The file
`.gitattributes` at the root of the repository sets every text file to LF, so
the worktree holds the bytes of the commit on every platform.

### The shell of the steps

Every step of the gate that runs a script declares `shell: bash`. The
default shell of a Windows runner is PowerShell, which does not understand
the scripts of the gate. The helpers that the steps share live in
`.github/scripts/runner-env.sh`:

| Helper                    | What it does                                            |
| ------------------------- | ------------------------------------------------------- |
| `aivo_runner_temp`        | The temporary directory of the runner, as a POSIX path.  |
| `aivo_runner_tool_cache`  | The tool cache of the runner, as a POSIX path.          |
| `aivo_runner_os`          | `macos`, `windows` or `linux`.                          |
| `aivo_runner_arch`        | `arm64` or `x64`.                                       |
| `aivo_sha256`             | The SHA-256 of a file, as hexadecimal.                  |
| `aivo_extract`            | The extraction of a `.zip` or a `.tar.gz`.               |

## 18. Maintaining the self-hosted runners

### The runner must be online

A job waits in the queue until a runner with the matching labels takes it. If
the machine is off, the jobs of the gate stay queued and the pull request
cannot merge.

```bash
# Is the runner registered and busy?
gh api repos/htdungvnn/htdung-aivo/actions/runners \
  --jq '.runners[] | "\(.name) \(.status) \(.busy)"'
```

### The work directory grows

The runner keeps its work directory between the jobs, and that is what makes
the store of pnpm and the cache of Turborepo warm. The directory holds
`node_modules` of every workspace, so it reaches a few gigabytes.

```bash
du -sh ~/aivo-runner/_work
```

On the Windows computer:

```powershell
"{0:N1} GB" -f ((Get-ChildItem C:\aivo-runner\_work -Recurse -File | Measure-Object Length -Sum).Sum / 1GB)
```

To clean it, stop the runner first. The next job rebuilds what it needs from
the store, which is warm either way.

On the Mac:

```bash
launchctl unload ~/Library/LaunchAgents/com.aivo.actions.runner.plist
rm -rf ~/aivo-runner/_work/htdung-aivo/htdung-aivo/node_modules
launchctl load ~/Library/LaunchAgents/com.aivo.actions.runner.plist
```

On the Windows computer:

```powershell
Stop-ScheduledTask -TaskName 'AIVO Actions Runner'
Remove-Item C:\aivo-runner\_work -Recurse -Force
Start-ScheduledTask -TaskName 'AIVO Actions Runner'
```

### Update the runner

On the Mac:

```bash
cd ~/aivo-runner
./run.sh --update
```

The runner updates itself when it is idle. The `launchd` agent restarts it
after the update, because the process is replaced.

On the Windows computer, stop the task, replace the files of the directory
and start the task again:

```powershell
Stop-ScheduledTask -TaskName 'AIVO Actions Runner'
Set-Location C:\aivo-runner
Invoke-WebRequest -Uri https://github.com/actions/runner/releases/download/v2.338.2/actions-runner-win-x64-2.338.2.zip -OutFile runner.zip
Expand-Archive -Path runner.zip -DestinationPath C:\aivo-runner -Force
Remove-Item runner.zip
Start-ScheduledTask -TaskName 'AIVO Actions Runner'
```

### The store of pnpm

The store of pnpm is the reason the gate is fast on the Mac. It holds the
packages of every workspace, and the install links them from the disk instead
of downloading them.

```bash
du -sh ~/Library/pnpm/store
```

A store that is empty means the first job of the day pays the download of the
whole store. That is slow but correct.

## 19. Troubleshooting the runner

### The job stays queued

The runner is offline, busy or its labels do not match.

```bash
gh api repos/htdungvnn/htdung-aivo/actions/runners \
  --jq '.runners[] | "\(.name) \(.status) \(.busy) \(.labels | map(.name) | join(","))"'
```

A runner with the labels `self-hosted, macOS, ARM64, aivo` or with the labels
`self-hosted, Windows, X64, aivo` matches every job of the gate.

In the automatic mode a job can also stay queued because of the race of the
availability: the detection saw the machine idle, and another run took it
before the jobs were dispatched. A job that is already queued is never
reassigned, so it waits for the machine instead of moving to the other one.
When the machine frees up, the job runs.

### The detection picked the hosted runner although a machine is idle

Open the run and read the summary of the `Detect the runner` job. It holds
the table of the runners that the API reported and the sentence that
explains the decision. The usual causes:

| Sentence in the summary                          | Cause                                                      |
| ------------------------------------------------ | ---------------------------------------------------------- |
| The detection failed (Resource not accessible by integration) | The token of the workflow cannot read the runners. Add the repository secret `AIVO_RUNNER_TOKEN`, a token with the repository permission Administration: Read-only. |
| The pull request comes from a fork               | The policy of the security: the code of a fork never runs on a self-hosted machine. |
| The pull request was opened by dependabot[bot]   | The same policy, for the pull requests of a bot.            |
| No self-hosted runner is online and idle         | The machines were offline or busy at the moment of the detection. |
| The value "..." is not one of macos, windows, github-hosted or auto | The repository variable `AIVO_RUNNER` holds a typo. Fix it or delete it. |

### The runner lost the connection to the server

```text
The self-hosted runner lost communication with the server. Verify the machine is running and the network is correct.
```

The Mac went to sleep in the middle of a job. The `caffeinate` wrapper of the
`launchd` agent prevents it. Check that the agent still runs it:

```bash
ps aux | grep -c "[c]affeinate"
```

On the Windows computer, the same message means that the machine slept or
that the network dropped. Disable the sleep of the machine:

```powershell
powercfg /change standby-timeout-ac 0
powercfg /change standby-timeout-dc 0
```

### The job fails on the hosted runner with a billing message

```text
The job was not started because recent account payments have failed or your spending limit needs to be increased.
```

The account reached its spending limit. The hosted runners are unavailable
until the limit is raised, and the gate keeps working on the Mac. Pin the
automatic runs to the Mac:

```bash
gh variable set AIVO_RUNNER --body "macos"
```

In the automatic mode the gate is on the hosted runner only when neither
self-hosted machine is idle, so the same pin also keeps the billing message
away from the runs that the machines can take.

### The workflow is rejected before a job starts

```text
The template is not valid. (.github/workflows/ci.yml (Line: 55, Col: 23)): A sequence was not expected
```

The workflow uses a YAML anchor or a YAML alias. The reader of GitHub Actions
does not support them, so no workflow of the gate uses them: the decision of
the runner is made in the job `runner`, and every job reads its outputs.
