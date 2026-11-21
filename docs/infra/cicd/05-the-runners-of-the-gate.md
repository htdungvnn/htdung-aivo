# The runners of the gate

This document is the guideline of the runners. It explains where the jobs of
the gate run, how to choose the machine, how to set up the self-hosted Mac,
and how to recover when the runner is not available.

## Contents

### [Part 5 — 14. The runners of the gate](05-the-runners-of-the-gate.md)

- [14. The runners of the gate](05-the-runners-of-the-gate.md#14-the-runners-of-the-gate)
- [15. Choosing the runner](05-the-runners-of-the-gate.md#15-choosing-the-runner)
- [16. Setting up the self-hosted Mac](05-the-runners-of-the-gate.md#16-setting-up-the-self-hosted-mac)
- [17. Maintaining the self-hosted Mac](05-the-runners-of-the-gate.md#17-maintaining-the-self-hosted-mac)
- [18. Troubleshooting the runner](05-the-runners-of-the-gate.md#18-troubleshooting-the-runner)

## 14. The runners of the gate

The gate of AIVO runs on two kinds of machines.

| Runner         | Labels                                        | What it is                                                   |
| -------------- | --------------------------------------------- | ------------------------------------------------------------ |
| The self-hosted Mac | `self-hosted`, `macOS`, `ARM64`, `aivo`  | The Mac of the developer, registered for this repository only. |
| The runner of GitHub | `ubuntu-latest`                          | A hosted runner of the plan of GitHub.                        |

The Mac is the default. A self-hosted runner does not consume the hosted
minutes of the plan, so the gate keeps running when the spending limit of the
account is reached.

The hosted runner is the fallback. It is a clean machine for every job, so it
is slower, and it costs the minutes of the plan.

The two are not mixed inside one run. Every job of a run uses the same
machine, so the log of a run is never split between two environments.

## 15. Choosing the runner

Every workflow resolves the runner from one expression:

```yaml
runs-on: >-
  ${{ fromJSON((inputs.runner || vars.AIVO_RUNNER || 'macos') == 'github-hosted'
      && '["ubuntu-latest"]'
      || '["self-hosted","macOS","ARM64","aivo"]') }}
```

The value is resolved in this order:

| Order | Source                                  | Applies to                                    |
| ----- | --------------------------------------- | --------------------------------------------- |
| 1     | The input `runner` of a manual dispatch | A run started by hand from the Actions tab.    |
| 2     | The repository variable `AIVO_RUNNER`   | An automatic run, so a push and a pull request. |
| 3     | `macos`                                | The default, so the self-hosted Mac.           |

### For a manual run

Open the **Actions** tab, pick the workflow, click **Run workflow** and choose
the runner in the **Where the jobs run** field.

| Choice          | Result                                                  |
| --------------- | ------------------------------------------------------- |
| Leave it empty  | The repository variable decides, and the Mac when that variable is empty too. |
| `macos`         | The self-hosted Mac of the developer.                   |
| `github-hosted` | The hosted runners of GitHub.                            |

### For the automatic runs

A push and a pull request carry no input, so the repository variable decides.
Set it in **Settings → Secrets and variables → Actions → Variables**.

```bash
# Move every automatic run to the hosted runners of GitHub.
gh variable set AIVO_RUNNER --body "github-hosted"

# Go back to the self-hosted Mac.
gh variable delete AIVO_RUNNER
```

The variable is not set by default, so a fresh clone of the repository runs on
the Mac.

### The input carries no default

This is deliberate. A default of `macos` would never be empty, so it would
always shadow the repository variable, and the variable could never move an
automatic run to the hosted runners.

### The expression is repeated in every job

GitHub Actions parses the workflows with its own reader, and that reader
supports neither the anchors nor the aliases of YAML. A workflow that uses
them is rejected before a single job starts, with the message:

```text
The template is not valid. (.github/workflows/ci.yml (Line: 55, Col: 23)): A sequence was not expected
```

The repetition is the price of a workflow that runs at all.

### The array is the only form that works

`fromJSON` builds the array of the labels. A single string with commas in it
is read as one label:

```yaml
# Wrong. The runner looks for a label that contains commas.
runs-on: "self-hosted,macOS,ARM64,aivo"

# Right. The runner looks for the four labels.
runs-on: ${{ fromJSON('["self-hosted","macOS","ARM64","aivo"]') }}
```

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

## 17. Maintaining the self-hosted Mac

### The runner must be online

A job waits in the queue until a runner with the matching labels takes it. If
the Mac is off, the jobs of the gate stay queued and the pull request cannot
merge.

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

To clean it, stop the runner first. The next job rebuilds what it needs from
the store, which is warm either way:

```bash
launchctl unload ~/Library/LaunchAgents/com.aivo.actions.runner.plist
rm -rf ~/aivo-runner/_work/htdung-aivo/htdung-aivo/node_modules
launchctl load ~/Library/LaunchAgents/com.aivo.actions.runner.plist
```

### Update the runner

```bash
cd ~/aivo-runner
./run.sh --update
```

The runner updates itself when it is idle. The `launchd` agent restarts it
after the update, because the process is replaced.

### The store of pnpm

The store of pnpm is the reason the gate is fast on the Mac. It holds the
packages of every workspace, and the install links them from the disk instead
of downloading them.

```bash
du -sh ~/Library/pnpm/store
```

A store that is empty means the first job of the day pays the download of the
whole store. That is slow but correct.

## 18. Troubleshooting the runner

### The job stays queued

The runner is offline, busy or its labels do not match.

```bash
gh api repos/htdungvnn/htdung-aivo/actions/runners \
  --jq '.runners[] | "\(.name) \(.status) \(.busy) \(.labels | map(.name) | join(","))"'
```

A runner with the labels `self-hosted, macOS, ARM64, aivo` matches every job
of the gate.

### The runner lost the connection to the server

```text
The self-hosted runner lost communication with the server. Verify the machine is running and the network is correct.
```

The Mac went to sleep in the middle of a job. The `caffeinate` wrapper of the
`launchd` agent prevents it. Check that the agent still runs it:

```bash
ps aux | grep -c "[c]affeinate"
```

### The job fails on the hosted runner with a billing message

```text
The job was not started because recent account payments have failed or your spending limit needs to be increased.
```

The account reached its spending limit. The hosted runners are unavailable
until the limit is raised, and the gate keeps working on the Mac. Move the
automatic runs back to the Mac:

```bash
gh variable delete AIVO_RUNNER
```

### The workflow is rejected before a job starts

```text
The template is not valid. (.github/workflows/ci.yml (Line: 55, Col: 23)): A sequence was not expected
```

The workflow uses a YAML anchor or a YAML alias. The reader of GitHub Actions
does not support them, so the expression of the runner must be written in
every `runs-on`.
