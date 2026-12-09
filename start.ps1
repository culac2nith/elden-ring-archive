$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$node = (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $node -and (Get-Command Get-AppxPackage -ErrorAction SilentlyContinue)) {
    $bundled = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object Version -Descending
    foreach ($package in $bundled) {
        $candidate = Join-Path $package.InstallLocation 'dependencies\node\bin\node.exe'
        if (Test-Path -LiteralPath $candidate) { $node = $candidate; break }
    }
}
if (-not $node) { throw "需要 Node.js 22.18 或更高版本。安装后请重新双击启动文件。" }
& $node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22 || a===22&&b>=18 ? 0 : 1)"
if ($LASTEXITCODE -ne 0) { throw "当前 Node.js 版本过低，需要 22.18 或更高版本。" }
if (-not (Test-Path -LiteralPath (Join-Path $root 'frontend\dist\index.html'))) {
    Push-Location (Join-Path $root 'frontend')
    try {
        npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw '前端构建失败。请先在 frontend 目录安装开发依赖。' }
    } finally { Pop-Location }
}
& $node (Join-Path $root 'scripts\launch.mjs')
exit $LASTEXITCODE
