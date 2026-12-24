# Orbit relic scan for Windows PowerShell 5.1 or newer. Orbit shows the command that runs this file.
#
# 1. Downloads Reliquary Archiver, the open-source reader Orbit uses, from its GitHub releases
#    (https://github.com/IceDynamix/reliquary-archiver) and checks its size and SHA-256.
# 2. Asks Windows for Administrator rights for the reader only. It listens to the game's network
#    traffic for up to 5 minutes while you enter the game.
# 3. Copies the result to your clipboard and saves it as orbit-scan.json in Downloads.
#
# Nothing is uploaded and nothing is installed. The reader is deleted afterwards.
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    # Keep this in step with server/scanner-pin.json. A test compares them.
    $engine = @{ version = '0.20.0'; bytes = 12358656; sha256 = 'ce4a5bb00ba0c3d681772d9151ac2332934dd1b497926c3d7994f40c2a94cd9d' }
    $asset = 'reliquary-archiver-pktmon-x64.exe'
    $repository = 'IceDynamix/reliquary-archiver'
    # Text the scan relies on: the flags it passes and the log lines it reads.
    $contract = 'exit-after-capture', 'no-update', 'headless', 'listening with a timeout', 'finished initialization', 'not supported yet'
    $reasons = @{
        privilege = 'Windows did not grant Administrator rights to the scanner.'
        engine = 'The scanner file changed after its check. Run the command again.'
        native = 'Windows could not start the scanner. Check Windows Security for a blocked app.'
        capture = 'The scanner stopped while running. Return to Click to Start and run the command again.'
        native_exit = 'The scanner closed with an error.'
        crash = 'The scanner crashed.'
        unsupported_version = 'The scanner does not support this game version yet. Try again after Reliquary updates.'
        capture_setup = 'Windows Packet Monitor could not start.'
        initialization_missing = 'No complete inventory arrived. Return to Click to Start, run the command again, and enter the game within 5 minutes.'
        export_missing = 'The scanner finished without writing a result.'
    }
    # A copy of server/scan-worker.ps1, which runs as Administrator. A test compares them.
    $worker = @'
param([Parameter(Mandatory=$true)][string]$Payload)
$ErrorActionPreference = 'Stop'
$settings = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Payload)) | ConvertFrom-Json
$run = [IO.Path]::GetFullPath($settings.directory)
$engine = [IO.Path]::GetFullPath($settings.engine)
$statusPath = Join-Path $run 'status.json'
$output = Join-Path $run 'output.json'
$stdout = Join-Path $run 'stdout.txt'
$stderr = Join-Path $run 'stderr.txt'
$nativeInputPath = Join-Path $run 'stdin.txt'
function Write-State([string]$state, [string]$reason = '') {
    $temporary = Join-Path $run 'status.tmp'
    [IO.File]::WriteAllText($temporary, (ConvertTo-Json -InputObject @{ state = $state; reason = $reason } -Compress), [Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $temporary -Destination $statusPath -Force
}
$mutex = [Threading.Mutex]::new($false, 'Local\OrbitReliquaryCapture')
$ownsMutex = $false
$child = $null
$stage = 'privilege'
try {
    try { $ownsMutex = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $ownsMutex = $true }
    if (-not $ownsMutex) { Write-State 'occupied'; exit 1 }
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = [Security.Principal.WindowsPrincipal]::new($identity)
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Elevation required' }
    $stage = 'engine'
    if ((Get-FileHash -LiteralPath $engine -Algorithm SHA256).Hash.ToLowerInvariant() -ne $settings.sha256 -or (Get-Item -LiteralPath $engine).Length -ne $settings.bytes) { throw 'Checksum mismatch' }
    $env:NO_SELF_UPDATE = '1'
    # Newer readers record warp history. Keep it in the run folder, which Orbit deletes after the scan.
    $env:RELIQUARY_ARCHIVER_DATA_DIR = Join-Path $run 'data'
    New-Item -ItemType Directory -Force -Path $env:RELIQUARY_ARCHIVER_DATA_DIR | Out-Null
    $env:RUST_LOG = 'reliquary_archiver=info'
    # EOF prevents the upstream panic handler from waiting for an invisible Enter prompt.
    [IO.File]::WriteAllText($nativeInputPath, '')
    Write-State 'starting'
    $stage = 'native'
    $child = Start-Process -FilePath $engine -WindowStyle Hidden -WorkingDirectory $run -ArgumentList @('--headless', '--no-update', '--exit-after-capture', '--timeout', '300', ('"' + $output + '"')) -RedirectStandardInput $nativeInputPath -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
    $null = $child.Handle
    $stage = 'capture'
    $listening = $false
    while (-not $child.HasExited) {
        if (-not $listening -and (Test-Path -LiteralPath $stdout) -and (Get-Item -LiteralPath $stdout).Length -le 1048576) {
            $text = Get-Content -LiteralPath $stdout -Raw -ErrorAction SilentlyContinue
            if ($text -match 'listening with a timeout') { $listening = $true; Write-State 'capturing' }
        }
        Start-Sleep -Milliseconds 400
        $child.Refresh()
    }
    $child.WaitForExit()
    $text = ''
    if ((Get-Item -LiteralPath $stdout).Length -le 1048576) { $text = Get-Content -LiteralPath $stdout -Raw }
    # The upstream CLI can export partial data on timeout. Require its initialization marker.
    if ($null -eq $child.ExitCode) { Write-State 'incomplete' 'exit_unknown' }
    elseif ($child.ExitCode -ne 0) { Write-State 'incomplete' 'native_exit' }
    elseif (Test-Path -LiteralPath (Join-Path $run 'crashlog.txt')) { Write-State 'incomplete' 'crash' }
    elseif ($text -match 'not supported yet|DecryptionKeyMissing') { Write-State 'incomplete' 'unsupported_version' }
    elseif ($text -match 'Capture initialization error|Failed to create capture|Failed to start packet capture|Cannot start capturing') { Write-State 'incomplete' 'capture_setup' }
    elseif ($text -notmatch 'finished initialization') { Write-State 'incomplete' 'initialization_missing' }
    elseif (-not (Test-Path -LiteralPath $output)) { Write-State 'incomplete' 'export_missing' }
    else { Write-State 'complete' }
} catch { Write-State 'failed' $stage }
finally {
    # Even a status-file error must not release the scan lease while the native reader is running.
    if ($null -ne $child -and -not $child.HasExited) { $child.WaitForExit() }
    if ($ownsMutex) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
'@
    function Get-Engine($candidate, [string]$path) {
        Invoke-WebRequest -UseBasicParsing -Uri "https://github.com/$repository/releases/download/v$($candidate.version)/$asset" -OutFile $path
        if ((Get-Item -LiteralPath $path).Length -ne $candidate.bytes -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $candidate.sha256) { throw 'The downloaded scanner did not pass its check. Nothing was run. Try again later.' }
    }
    $run = $null
    $child = $null
    try {
        if ($env:OS -ne 'Windows_NT' -or -not [Environment]::Is64BitOperatingSystem -or $env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { throw 'This scan needs Windows x64, on the PC that runs HSR.' }
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        $run = Join-Path ([IO.Path]::GetTempPath()) "orbit-scan-$([guid]::NewGuid())"
        New-Item -ItemType Directory -Path $run | Out-Null
        $enginePath = Join-Path $run $asset

        Write-Host 'Orbit scan: getting the scanner from GitHub...'
        # Game updates often need a newer reader. Anything unexpected falls back to the reviewed version.
        $ready = $false
        try {
            if ($env:ORBIT_SCANNER_AUTO_UPDATE -eq 'off') { throw 'Automatic updates are off.' }
            $release = Invoke-RestMethod -UseBasicParsing -Uri "https://api.github.com/repos/$repository/releases/latest" -TimeoutSec 20
            $file = $release.assets | Where-Object { $_.name -eq $asset } | Select-Object -First 1
            if ($release.tag_name -match '^v(\d{1,4}\.\d{1,4}\.\d{1,4})$' -and [version]$Matches[1] -gt [version]$engine.version -and -not $release.draft -and -not $release.prerelease) {
                $latest = @{ version = $Matches[1]; bytes = $file.size }
                if ($file.digest -match '^sha256:([0-9a-f]{64})$' -and $file.size -le 150MB) {
                    $latest.sha256 = $Matches[1]
                    Get-Engine $latest $enginePath
                    $text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($enginePath))
                    if (-not ($contract | Where-Object { -not $text.Contains($_) })) { $engine = $latest; $ready = $true }
                    $text = $null
                }
            }
        } catch { $ready = $false }
        if (-not $ready) { Get-Engine $engine $enginePath }
        Write-Host "Reliquary $($engine.version) passed its check."

        $workerPath = Join-Path $run 'scan-worker.ps1'
        [IO.File]::WriteAllText($workerPath, $worker, [Text.UTF8Encoding]::new($false))
        $payload = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -Compress @{ engine = $enginePath; bytes = $engine.bytes; sha256 = $engine.sha256; directory = $run })))
        $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
        Write-Host 'Stay on Click to Start in HSR and approve the Windows prompt.'
        try { $child = Start-Process -FilePath $powershell -Verb RunAs -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $workerPath + '"'), '-Payload', $payload) }
        catch { throw 'Windows did not start the scanner. Run the command again and approve the prompt.' }
        $null = $child.Handle

        $statusPath = Join-Path $run 'status.json'
        $status = $null
        $announced = $false
        do {
            $exited = $child.HasExited
            if ($exited -or -not $announced) {
                # The helper replaces this file at any moment: never block it, and treat a failed read as "try again".
                try {
                    $stream = [IO.File]::Open($statusPath, 'Open', 'Read', 'ReadWrite, Delete')
                    try { $status = [IO.StreamReader]::new($stream).ReadToEnd() | ConvertFrom-Json } finally { $stream.Dispose() }
                } catch { }
            }
            if (-not $announced -and $status.state -eq 'capturing') { $announced = $true; Write-Host 'Listening. Enter the game now, or log out and in again. You have 5 minutes.' -ForegroundColor Yellow }
            if (-not $exited) { Start-Sleep -Milliseconds 400 }
        } until ($exited)
        if ($status.state -eq 'occupied') { throw 'Another Orbit scan is running. Wait for it to finish.' }
        if ($status.state -ne 'complete') {
            $reason = if ($status.reason) { $reasons[[string]$status.reason] }
            if (-not $reason) { $reason = 'The scan did not finish. Return to Click to Start and run the command again.' }
            throw $reason
        }

        $output = Join-Path $run 'output.json'
        if ((Get-Item -LiteralPath $output).Length -gt 20MB) { throw 'The result is larger than the 20 MB Orbit can import.' }
        # The text is passed on untouched, so SPD keeps its exact decimals.
        $json = [IO.File]::ReadAllText($output)
        $saved = $null
        try {
            $target = Join-Path (Join-Path $env:USERPROFILE 'Downloads') 'orbit-scan.json'
            [IO.File]::WriteAllText($target, $json, [Text.UTF8Encoding]::new($false))
            $saved = $target
        } catch { }
        $copied = $false
        try {
            Add-Type -AssemblyName System.Windows.Forms
            $data = [Windows.Forms.DataObject]::new()
            $data.SetData([Windows.Forms.DataFormats]::UnicodeText, $json)
            # Keeps the export out of clipboard history and cloud clipboard sync.
            $data.SetData('ExcludeClipboardContentFromMonitorProcessing', [IO.MemoryStream]::new([byte[]](0, 0, 0, 0)))
            [Windows.Forms.Clipboard]::SetDataObject($data, $true, 10, 200)
            $copied = $true
        } catch { }
        if ($copied) { Write-Host 'Done. Go back to Orbit and choose Paste scan.' -ForegroundColor Green }
        elseif ($saved) { Write-Host 'Done, but Windows blocked the clipboard. Import the file below in Orbit.' -ForegroundColor Yellow }
        else { throw 'The scan worked, but the result could not be copied or saved.' }
        if ($saved) { Write-Host "Also saved as $saved" }
    } catch {
        Write-Host "Scan stopped: $($_.Exception.Message)" -ForegroundColor Red
    } finally {
        if ($child -and -not $child.HasExited) { Write-Host 'Waiting for the scanner to close, up to 5 minutes...'; $child.WaitForExit() }
        if ($run -and (Test-Path -LiteralPath $run)) {
            try { Remove-Item -LiteralPath $run -Recurse -Force } catch { Write-Host "Could not delete the temporary folder $run. You can delete it yourself." -ForegroundColor Yellow }
        }
    }
}
