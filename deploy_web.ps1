# VitaShift — Web-App Deploy nach https://app.manawa-technologies.ch
# Baut die Flutter-Web-App, lädt sie in den S3-Bucket und leert den CloudFront-Cache.
# Voraussetzung: flutter + aws cli installiert und konfiguriert (aws configure)
#
# Aufruf: powershell -ExecutionPolicy Bypass -File deploy_web.ps1

$ErrorActionPreference = "Stop"

$BUCKET          = "vitashift-web-app-080050138576"
$DISTRIBUTION_ID = "E25NDDBNQODR0E"

Set-Location $PSScriptRoot

Write-Host "1/3 Baue Web-App..." -ForegroundColor Cyan
flutter build web --release --no-wasm-dry-run
if ($LASTEXITCODE -ne 0) { throw "flutter build web fehlgeschlagen" }

# .env nie öffentlich ausliefern — die Web-App lädt sie nicht (siehe main.dart)
Remove-Item "build/web/assets/.env" -Force -ErrorAction SilentlyContinue

Write-Host "2/3 Lade nach S3 hoch..." -ForegroundColor Cyan
# Assets, CanvasKit, Icons: 1 Tag Cache
aws s3 sync build/web "s3://$BUCKET" --delete --exclude ".last_build_id" `
    --cache-control "public, max-age=86400" --only-show-errors
if ($LASTEXITCODE -ne 0) { throw "s3 sync fehlgeschlagen" }

# Einstiegsdateien immer frisch laden, damit Updates sofort ankommen
$entryFiles = "index.html", "flutter_bootstrap.js", "flutter_service_worker.js",
              "flutter.js", "main.dart.js", "version.json", "manifest.json"
foreach ($f in $entryFiles) {
    aws s3 cp "build/web/$f" "s3://$BUCKET/$f" --cache-control "no-cache" --only-show-errors
    if ($LASTEXITCODE -ne 0) { throw "Upload von $f fehlgeschlagen" }
}

# .mjs-Module (Amplify-Login-Worker) brauchen einen JavaScript-MIME-Type —
# S3 liefert sie sonst als text/plain aus, der Browser lehnt sie ab und der
# Login hängt endlos.
Get-ChildItem build/web -Recurse -Filter *.mjs | ForEach-Object {
    $key = $_.FullName.Substring((Resolve-Path build/web).Path.Length + 1).Replace('\', '/')
    aws s3 cp $_.FullName "s3://$BUCKET/$key" --content-type "text/javascript" `
        --cache-control "public, max-age=86400" --only-show-errors
    if ($LASTEXITCODE -ne 0) { throw "Upload von $key fehlgeschlagen" }
}

Write-Host "3/3 Leere CloudFront-Cache..." -ForegroundColor Cyan
aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*" `
    --query "Invalidation.Id" --output text
if ($LASTEXITCODE -ne 0) { throw "CloudFront-Invalidation fehlgeschlagen" }

Write-Host ""
Write-Host "Fertig: https://app.manawa-technologies.ch" -ForegroundColor Green
