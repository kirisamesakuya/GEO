# 从上游 shadcn-lar 同步 .claude/skills（需可访问 GitHub）
# 用法（在项目根目录）:
#   powershell -ExecutionPolicy Bypass -File scripts/sync-shadcn-lar-skills.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Vendor = Join-Path $Root ".vendor\shadcn-lar"
$Repo = "https://github.com/binjuhor/shadcn-lar.git"

if (-not (Test-Path $Vendor)) {
    Write-Host "Cloning $Repo ..."
    git clone --depth 1 $Repo $Vendor
} else {
    Write-Host "Updating $Vendor ..."
    Push-Location $Vendor
    git pull --ff-only
    Pop-Location
}

$Src = Join-Path $Vendor ".claude\skills"
$Dest = Join-Path $Root ".cursor\skills\upstream-shadcn-lar"

if (-not (Test-Path $Src)) {
    Write-Error "Source not found: $Src"
}

Write-Host "Copying skills to $Dest ..."
if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
New-Item -ItemType Directory -Force -Path $Dest | Out-Null
Copy-Item -Path (Join-Path $Src "*") -Destination $Dest -Recurse -Force

Write-Host "Done. GEO 主技能仍为 .cursor/skills/shadcn-lar/ — upstream 仅供参考，避免重复激活。"
