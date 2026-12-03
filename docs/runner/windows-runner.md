# Setup GitHub Actions Self-Hosted Runner on Windows

## 1. Requirements

- Windows 10/11 or Windows Server (x64)
- GitHub repository with Actions enabled
- Administrator access
- PowerShell
- Internet connection

## 2. Create Runner Directory

Open PowerShell as Administrator.

```powershell
New-Item -ItemType Directory -Force -Path C:\actions-runner
cd C:\actions-runner
```

## 3. Download GitHub Actions Runner

Runner version: `2.338.2`

```powershell
Invoke-WebRequest `
  -Uri "https://github.com/actions/runner/releases/download/v2.338.2/actions-runner-win-x64-2.338.2.zip" `
  -OutFile "actions-runner.zip"
```

Verify SHA256 checksum:

```powershell
$expected = "a1f17aa987fc8158bc7521d284912267a0d01b7c2c4684b33c86783b5e8221cc"

$actual = (Get-FileHash "actions-runner.zip" -Algorithm SHA256).Hash

if ($actual -ne $expected) {
    throw "Checksum mismatch"
}
```

Extract:

```powershell
Expand-Archive -Path "actions-runner.zip" -DestinationPath "." -Force
```

## 4. Register Runner with GitHub

Navigate to:

GitHub Repository → Settings → Actions → Runners → New self-hosted runner

Select:

- Operating System: Windows
- Architecture: x64

Copy the registration command from GitHub.

Example:

```powershell
.\config.cmd --url https://github.com/OWNER/REPO --token YOUR_TOKEN
```

Replace:

- `OWNER`: GitHub username or organization
- `REPO`: Repository name
- `YOUR_TOKEN`: Temporary registration token from GitHub

Never commit or share the registration token.

## 5. Configure Runner

Follow the interactive prompts.

### Runner Group

```text
Enter the name of the runner group to add this runner to:
[press Enter for Default]
```

Press Enter.

```text
Default
```

### Runner Name

```text
Enter the name of runner:
```

Enter:

```text
htdung-aivo-win64
```

### Additional Labels

```text
Enter any additional labels:
```

Enter:

```text
aivo
```

Default labels:

- self-hosted
- Windows
- X64

Custom label:

- aivo

### Work Directory

```text
Enter name of work folder:
[press Enter for _work]
```

Press Enter.

Workspace:

```text
C:\actions-runner\_work
```

## 6. Install Runner as Windows Service

When prompted:

```text
Would you like to run the runner as service? (Y/N)
```

Enter:

```text
Y
```

Service account:

```text
User account to use for the service
[press Enter for NT AUTHORITY\NETWORK SERVICE]
```

Press Enter.

Default account:

```text
NT AUTHORITY\NETWORK SERVICE
```

Wait for service installation to complete.

Note:

The service account must have access to all required development tools.

For AIVO, verify access to:

- Node.js
- pnpm
- Git
- Wrangler
- Android SDK (if required)
- EAS CLI (if required)

Tools installed only for the interactive Windows user may not be available to NETWORK SERVICE.

## 7. Start Windows Runner Service

Open PowerShell as Administrator.

Check service:

```powershell
Get-Service actions.runner*
```

Start service if stopped:

```powershell
Get-Service actions.runner* | Start-Service
```

Check again:

```powershell
Get-Service actions.runner*
```

Expected result:

```text
Status    Name
------    ----
Running   actions.runner...
```

The runner service is now running.

No need to execute `run.cmd` when using Windows Service.

## 8. Verify Runner Online

Navigate to:

GitHub Repository → Settings → Actions → Runners

Expected runner:

```text
Name: htdung-aivo-win64
OS: Windows
Architecture: X64
Group: Default
Labels:
  - self-hosted
  - Windows
  - X64
  - aivo
Status: Idle
```

Status meanings:

- Idle: Online and waiting for jobs
- Active: Currently executing a job
- Offline: Not connected to GitHub

## 9. Configure GitHub Actions Workflows

Update workflow files:

```text
.github/workflows/*.yml
```

Use Windows self-hosted runner:

```yaml
jobs:
  build:
    runs-on: [self-hosted, Windows, X64, aivo]

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Enable Corepack
        shell: pwsh
        run: corepack enable

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Run lint
        run: pnpm turbo run lint

      - name: Type check
        run: pnpm turbo run check-types

      - name: Run tests
        run: pnpm turbo run test
```

Ensure the installed pnpm version matches the repository's packageManager configuration.

For production, pin GitHub Actions to trusted commit SHAs where appropriate.

## 10. Manage Runner Service

### Check Status

```powershell
Get-Service actions.runner*
```

### Start

```powershell
Get-Service actions.runner* | Start-Service
```

### Stop

```powershell
Get-Service actions.runner* | Stop-Service
```

### Restart

```powershell
Get-Service actions.runner* | Restart-Service
```

### Enable Automatic Startup

```powershell
Get-Service actions.runner* | Set-Service -StartupType Automatic
```

The runner will start automatically when Windows boots.

## 11. Troubleshooting

### Runner Offline

Check service:

```powershell
Get-Service actions.runner*
```

Restart:

```powershell
Get-Service actions.runner* | Restart-Service
```

### Workflows Stuck in Queued

Verify:

1. Runner is Online.
2. Runner labels match `runs-on`.
3. Runner group allows repository access.
4. Runner is not busy.
5. Workflow permissions are configured correctly.

### pnpm Not Found

Check:

```powershell
where.exe node
where.exe pnpm
```

If tools are available only to the logged-in user, install them system-wide or configure the service account environment.

### Windows Command Compatibility

Avoid Linux-specific commands in PowerShell workflows.

Examples:

```powershell
# Remove directory
Remove-Item -Recurse -Force ./dist

# Copy files
Copy-Item ./source ./destination -Recurse

# Create directory
New-Item -ItemType Directory -Force ./output
```

For Node.js scripts using `execFileSync`, Windows batch shims such as `pnpm.cmd` require Windows-compatible process invocation.

### Check Runner Logs

```powershell
cd C:\actions-runner

Get-ChildItem .\_diag\
```

Read latest log:

```powershell
Get-ChildItem .\_diag\*.log |
    Sort-Object LastWriteTi*e -Descending |
    Select-Object *First 1 |
    Get-Content -Tail 10*
```

## 12. Security Recommendati*ns

- Use a*dedicated Windows runner machine.
* Avoid*running untrusted pull-request*code on persistent runners.
- Rest*ict repository*and runner-group access.
- Keep Wi*dows, runner, and development tool* updated.
- Never expose GitHub to*ens or deployment*secrets.
- Use least*privilege service accounts.
- Prot*ct*deployment environments with*GitHub environment*rules.

## 13. AIVO Runner*Configuration Summary

| Setting |*Value |
|*--|---|
| Operating System | Windo*s x64 |
| Runner Directory | C:\ac*ions-runner |
| Runner Name | htdu*g-aivo-win*4 |
| Runner Group | Default |
| W*rk Directory | _work |
| Service A*count | NT AUTHORITY\NETWORK SERVI*E |
| Service Startup*| Automatic |
| Custom*Label | aivo |
| Runner Mode | Win*ows Service |

Recommended workflo* configuration:

```yaml
runs-on: *self-hosted, Windows, X64, aivo]
`*`

## 14. Final Checklist

- [x] D*wnload Windows runner
- [x] Extrac* runner
- [x] Authenticate with Gi*Hub
- [x] Register runner
- [x] Co*figure runner group
- [x] Configur* runner name
- [x] Configure works*ace
- [x] Install Windows Service
* [x] Start runner service
- *x] Verify service is Running
- [ ]*Verify runner is*Online on GitHub
- [ ] Verify work*low labels
- [ ] Run CI workflow s*ccessfully
- [ ] Verify deployment*workflow
- [ ] Verify automatic st*rtup after Windows reboot

## Resu*t

Windows GitHub Actions Runner h*s been installed and its
Windows S*rvice is running.

Git*ub connectivity and successful*CI/CD execution must
still be veri*ied from the repository's Actions *nterface.
````*
