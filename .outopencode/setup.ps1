<#
.SYNOPSIS
    Install this .outopencode/ package into the opencode global config directory on Windows.
.DESCRIPTION
    Copies AGENTS.md, agents/, skills/, references/, and plugins/ into the opencode config
    directory (default: $HOME\.config\opencode, or $env:OPENCODE_CONFIG_DIR if set), and records
    everything it wrote in .outopencode-manifest. That manifest is what makes a re-run safe:

      - a file the manifest says we installed, that you have not edited since, is overwritten
        in place with no backup - it is ours, not yours
      - a file we did not install, or one you edited after we installed it, is copied into
        .outopencode-backup\<timestamp>\ before being replaced
      - a file a previous version installed that this version no longer ships (a renamed agent,
        a moved reference) is removed, so a rename cannot leave both the old and the new name
        loadable at once

    Without the manifest an installer cannot tell its own output from your files, so a second
    run backs up its own first run and destroys the original backup.

    opencode.json is seeded only when the target does not already have one, and is never
    overwritten or pruned - your model, provider, and MCP settings live there.

    references/ deliberately lives at the top level, not nested under agents/ or skills/ -
    opencode scans those directories for agent/skill definitions, and a reference doc dropped
    in there gets picked up and shown in the GUI as if it were an agent or command.
.PARAMETER Target
    Install into this directory instead of the default.
.PARAMETER Force
    Overwrite without backing anything up. The legacy sweep still backs up - it removes
    names we cannot prove are ours.
.PARAMETER DryRun
    Print what would happen; change nothing.
.PARAMETER Version
    Print the installer version and exit.
.EXAMPLE
    .\setup.ps1
.EXAMPLE
    .\setup.ps1 -DryRun
.EXAMPLE
    .\setup.ps1 -Target C:\temp\opencode-test
#>
[CmdletBinding()]
param(
    [string]$Target = $(if ($env:OPENCODE_CONFIG_DIR) { $env:OPENCODE_CONFIG_DIR } else { Join-Path $HOME '.config\opencode' }),
    [switch]$Force,
    [switch]$DryRun,
    [switch]$Version
)

$ProgName = 'outopencode-setup'
$VersionString = '2.0.0'

if ($Version) {
    Write-Output "$ProgName $VersionString"
    exit 0
}

$ErrorActionPreference = 'Stop'
$SrcDir = $PSScriptRoot

$ManifestName = '.outopencode-manifest'
$BackupRootName = '.outopencode-backup'
# plugins/ is the only tree that ships executable code: opencode auto-loads
# plugins/*.{ts,js} at startup, with no opencode.json entry. Seed-Config will not
# touch an existing opencode.json, so a config entry would never reach anyone who
# already has one - a flat file in this tree always does.
$SrcTrees = @('agents', 'skills', 'references', 'plugins')

# Artifacts of installs predating the manifest (the css -> style and
# planner/reviewer -> plan++/review++ renames, and deep-dive references that used to sit
# under agents/ where opencode surfaced them as bogus agents).
#
# These names are not ours to claim: a user may have written their own agents/planner.md.
# So they are swept only on a pre-manifest target (no manifest = an install that predates
# it, or a first-time install), and the sweep always backs up first - even under -Force,
# which otherwise skips backups. Once a manifest exists, the prune above knows exactly
# what we installed and this list is not consulted again.
$LegacyPaths = @(
    'agents/css.md'
    'agents/planner.md'
    'agents/reviewer.md'
    'agents/references/css-deep-dive.md'
    'agents/references/java-deep-dive.md'
    'agents/references/k8s-deep-dive.md'
    'agents/references/react-deep-dive.md'
    'agents/references/spring-deep-dive.md'
    'references/css-deep-dive.md'
    'references/java-deep-dive.md'
    'references/k8s-deep-dive.md'
    'references/react-deep-dive.md'
    'references/spring-deep-dive.md'
)

$ManifestPath = Join-Path $Target $ManifestName
$BackupDir = Join-Path (Join-Path $Target $BackupRootName) (Get-Date -Format 'yyyyMMdd-HHmmss')
$Would = if ($DryRun) { 'would have ' } else { '' }

# Paths are stored in the manifest with forward slashes so the bash and PowerShell
# installers can read each other's manifests.
$OldManifest = @{}
$HadManifest = Test-Path -LiteralPath $ManifestPath
if ($HadManifest) {
    foreach ($line in Get-Content -LiteralPath $ManifestPath) {
        if (-not $line) { continue }
        $parts = $line -split "`t", 2
        if ($parts.Count -eq 2) { $OldManifest[$parts[1]] = $parts[0] }
    }
}
$NewManifest = [System.Collections.Generic.List[string]]::new()
$NewPaths = [System.Collections.Generic.HashSet[string]]::new()

function Write-Note {
    param([Parameter(Mandatory)][string]$Message)
    Write-Host "${ProgName}: $Message"
}

function Invoke-Step {
    param([Parameter(Mandatory)][scriptblock]$Action)
    if (-not $DryRun) { & $Action }
}

function Get-Hash256 {
    param([Parameter(Mandatory)][string]$Path)
    (Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash.ToLower()
}

function Resolve-Dest {
    param([Parameter(Mandatory)][string]$Rel)
    Join-Path $Target ($Rel -replace '/', [System.IO.Path]::DirectorySeparatorChar)
}

# Backup-Item <rel> - preserve Target\rel under the timestamped backup dir.
function Backup-Item {
    param([Parameter(Mandatory)][string]$Rel)
    $dest = Resolve-Dest $Rel
    $backup = Join-Path $BackupDir ($Rel -replace '/', [System.IO.Path]::DirectorySeparatorChar)
    Invoke-Step {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $backup) | Out-Null
        Copy-Item -LiteralPath $dest -Destination $backup -Force
    }.GetNewClosure()
    Write-Note "${Would}backed up $Rel -> $BackupRootName\$(Split-Path -Leaf $BackupDir)\$Rel"
}

# Install-PackageFile <rel> - copy the packaged file over Target\rel, backing the
# destination up first unless we installed it and it is untouched.
function Install-PackageFile {
    param([Parameter(Mandatory)][string]$Rel)

    $src = Join-Path $SrcDir ($Rel -replace '/', [System.IO.Path]::DirectorySeparatorChar)
    $dest = Resolve-Dest $Rel
    $srcHash = Get-Hash256 $src

    if (Test-Path -LiteralPath $dest) {
        $current = Get-Hash256 $dest
        # Already exactly what we ship: nothing to do, and nothing to back up.
        if ($current -eq $srcHash) {
            $NewManifest.Add("$srcHash`t$Rel") | Out-Null
            $NewPaths.Add($Rel) | Out-Null
            return
        }
        # Ours and unmodified since we wrote it -> overwrite silently. Anything else (a
        # file we never installed, or one the user edited) is preserved before replacing.
        $recorded = $OldManifest[$Rel]
        if (-not $Force -and $current -ne $recorded) {
            Backup-Item $Rel
        }
    }

    Invoke-Step {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dest) | Out-Null
        Copy-Item -LiteralPath $src -Destination $dest -Force
    }.GetNewClosure()

    $NewManifest.Add("$srcHash`t$Rel") | Out-Null
    $NewPaths.Add($Rel) | Out-Null
}

# Remove-StaleFile <rel> <reason> - drop a file this version no longer ships, keeping a
# backup of it first if the user had changed it.
function Remove-StaleFile {
    param([Parameter(Mandatory)][string]$Rel, [Parameter(Mandatory)][string]$Reason)

    $dest = Resolve-Dest $Rel
    if (-not (Test-Path -LiteralPath $dest)) { return }

    if (-not $Force) {
        $current = Get-Hash256 $dest
        if ($current -ne $OldManifest[$Rel]) { Backup-Item $Rel }
    }

    Invoke-Step { Remove-Item -LiteralPath $dest -Force }.GetNewClosure()
    Write-Note "${Would}removed $Rel ($Reason)"
}

Invoke-Step { New-Item -ItemType Directory -Force -Path $Target | Out-Null }.GetNewClosure()

Install-PackageFile 'AGENTS.md'
foreach ($tree in $SrcTrees) {
    $treeDir = Join-Path $SrcDir $tree
    if (-not (Test-Path -LiteralPath $treeDir)) { continue }
    $prefix = (Resolve-Path -LiteralPath $SrcDir).Path
    Get-ChildItem -LiteralPath $treeDir -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($prefix.Length).TrimStart('\', '/') -replace '\\', '/'
        Install-PackageFile $rel
    }
}

# Prune: anything the last install wrote that this one does not ship.
foreach ($rel in $OldManifest.Keys) {
    if (-not $NewPaths.Contains($rel)) { Remove-StaleFile $rel 'no longer shipped' }
}

# Sweep the pre-manifest leftovers - only from a target with no manifest, and never
# without a backup. We cannot prove any of these files is ours (we no longer ship them,
# so there is no hash to compare), so the user always gets a copy back.
if (-not $HadManifest) {
    foreach ($rel in $LegacyPaths) {
        $dest = Resolve-Dest $rel
        if (-not (Test-Path -LiteralPath $dest)) { continue }
        Backup-Item $rel
        Invoke-Step { Remove-Item -LiteralPath $dest -Force }.GetNewClosure()
        Write-Note "${Would}removed $rel (superseded by an earlier rename; a copy is in the backup)"
    }
}

# A removed agent or reference can leave its directory behind.
Invoke-Step {
    foreach ($tree in $SrcTrees) {
        $treeDir = Join-Path $Target $tree
        if (-not (Test-Path -LiteralPath $treeDir)) { continue }
        Get-ChildItem -LiteralPath $treeDir -Recurse -Directory |
            Sort-Object { $_.FullName.Length } -Descending |
            Where-Object { -not (Get-ChildItem -LiteralPath $_.FullName -Force) } |
            Remove-Item -Force
    }
}.GetNewClosure()

# opencode.json is seeded only when the target has none. An existing one holds the user's
# model/provider/MCP settings and is never touched.
$configDest = Join-Path $Target 'opencode.json'
if (Test-Path -LiteralPath $configDest) {
    Write-Note 'kept existing opencode.json (not overwritten)'
}
else {
    Invoke-Step {
        Copy-Item -LiteralPath (Join-Path $SrcDir 'opencode.json') -Destination $configDest -Force
    }.GetNewClosure()
    Write-Note "${Would}seeded opencode.json"
}

Invoke-Step {
    Set-Content -LiteralPath $ManifestPath -Value $NewManifest -Encoding utf8
}.GetNewClosure()

Write-Note "${Would}installed $($NewManifest.Count) files into $Target"
if ($DryRun) { Write-Note '(dry run: nothing was changed)' }
