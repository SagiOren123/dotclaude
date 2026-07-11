<#
.SYNOPSIS
    Install this .outopencode/ package into the opencode global config directory on Windows.
.DESCRIPTION
    Copies AGENTS.md, opencode.json, agents/, skills/, and references/ into the opencode config
    directory (default: $HOME\.config\opencode, or $env:OPENCODE_CONFIG_DIR if set). Any file
    this would overwrite is backed up to NAME.bak first, so a re-run never silently discards
    local edits. references/ deliberately lives at the top level, not nested under agents/ or
    skills/ - opencode scans those directories for agent/skill definitions, and a reference doc
    dropped in there gets picked up and shown in the GUI as if it were an agent or command.
.PARAMETER Target
    Install into this directory instead of the default.
.PARAMETER Force
    Overwrite existing files without writing a .bak copy.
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
$VersionString = '1.0.0'

if ($Version) {
    Write-Output "$ProgName $VersionString"
    exit 0
}

$ErrorActionPreference = 'Stop'
$SrcDir = $PSScriptRoot

function Invoke-Step {
    param([Parameter(Mandatory)][scriptblock]$Action, [Parameter(Mandatory)][string]$Description)
    if ($DryRun) {
        Write-Host "would run: $Description" -ForegroundColor DarkGray
    }
    else {
        & $Action
    }
}

# Install-File <src> <dest> - backs up an existing dest to dest.bak unless
# -Force was given, then copies src over it.
function Install-File {
    param([Parameter(Mandatory)][string]$SrcPath, [Parameter(Mandatory)][string]$DestPath)

    if ((Test-Path -LiteralPath $DestPath) -and -not $Force) {
        $backup = "$DestPath.bak"
        Invoke-Step -Description "copy $DestPath -> $backup" -Action {
            Copy-Item -LiteralPath $DestPath -Destination $backup -Force
        }.GetNewClosure()
        Write-Host "$ProgName`: backed up $DestPath -> $backup"
    }

    $destDir = Split-Path -Parent $DestPath
    Invoke-Step -Description "mkdir $destDir" -Action {
        New-Item -ItemType Directory -Force -Path $destDir | Out-Null
    }.GetNewClosure()
    Invoke-Step -Description "copy $SrcPath -> $DestPath" -Action {
        Copy-Item -LiteralPath $SrcPath -Destination $DestPath -Force
    }.GetNewClosure()
}

# Install-Tree <srcDir> <destDir> - installs every file under srcDir, preserving
# its relative path under destDir, backing up conflicts per-file.
function Install-Tree {
    param([Parameter(Mandatory)][string]$SrcDirPath, [Parameter(Mandatory)][string]$DestDirPath)

    if (-not (Test-Path -LiteralPath $SrcDirPath)) {
        return
    }
    Get-ChildItem -LiteralPath $SrcDirPath -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring((Resolve-Path -LiteralPath $SrcDirPath).Path.Length).TrimStart('\', '/')
        Install-File -SrcPath $_.FullName -DestPath (Join-Path $DestDirPath $rel)
    }
}

Invoke-Step -Description "mkdir $Target" -Action {
    New-Item -ItemType Directory -Force -Path $Target | Out-Null
}.GetNewClosure()

Install-File -SrcPath (Join-Path $SrcDir 'AGENTS.md') -DestPath (Join-Path $Target 'AGENTS.md')
Install-File -SrcPath (Join-Path $SrcDir 'opencode.json') -DestPath (Join-Path $Target 'opencode.json')
Install-Tree -SrcDirPath (Join-Path $SrcDir 'agents') -DestDirPath (Join-Path $Target 'agents')
Install-Tree -SrcDirPath (Join-Path $SrcDir 'skills') -DestDirPath (Join-Path $Target 'skills')
Install-Tree -SrcDirPath (Join-Path $SrcDir 'references') -DestDirPath (Join-Path $Target 'references')

Write-Host "$ProgName`: installed into $Target"
