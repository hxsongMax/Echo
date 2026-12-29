param($jdk=$env:JAVA_HOME,$tools="$env:ANDROID_HOME\build-tools\35.0.0",$platform="$env:ANDROID_HOME\platforms\android-35",$keystore='',$out="$PSScriptRoot\..\Echo-local.apk")
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try{
$env:JAVA_HOME=(Resolve-Path $jdk).Path
$env:Path="$env:JAVA_HOME\bin;$env:Path"
function Invoke-BuildTool($exe){ & $exe @args
 if($LASTEXITCODE){throw "$exe failed"} }
$jar="$platform\android.jar"
$qr="libs\core-3.5.3.jar"
$b=Join-Path $env:TEMP ("echo-"+[guid]::NewGuid())
New-Item -ItemType Directory "$b\classes","$b\dex" | Out-Null
Invoke-BuildTool "$tools\aapt2.exe" compile --dir res -o "$b\res.zip"
Invoke-BuildTool "$tools\aapt2.exe" link -I $jar --manifest AndroidManifest.xml --java $b -A assets -o "$b\app.apk" "$b\res.zip"
Invoke-BuildTool javac -encoding UTF-8 -source 8 -target 8 -classpath $qr -bootclasspath "$jar;$platform\core-for-system-modules.jar;$tools\core-lambda-stubs.jar" -d "$b\classes" Main.java QrCodec.java QrScan.java ReportImage.java Reminder.java Agenda.java Archive.java CameraFile.java "$b\cn\zjb\echo\R.java"
Invoke-BuildTool jar cf "$b\classes.jar" -C "$b\classes" .
Invoke-BuildTool java -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $jar --output "$b\dex" "$b\classes.jar" $qr
Invoke-BuildTool jar uf "$b\app.apk" -C "$b\dex" classes.dex
Invoke-BuildTool "$tools\zipalign.exe" -f -p 4 "$b\app.apk" "$b\aligned.apk"

if(!$keystore){
 $dir=Join-Path $env:LOCALAPPDATA 'EchoBuild'
 $keystore=Join-Path $dir 'local.p12'
 if(!(Test-Path -LiteralPath $keystore)){
  New-Item -ItemType Directory -Force $dir|Out-Null
  $env:ECHO_SIGN=[guid]::NewGuid().ToString('N')
  ConvertTo-SecureString $env:ECHO_SIGN -AsPlainText -Force | ConvertFrom-SecureString | Set-Content "$dir\local.dpapi"
  Invoke-BuildTool keytool -genkeypair -keystore $keystore -alias local -storetype PKCS12 "-storepass:env" ECHO_SIGN "-keypass:env" ECHO_SIGN -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Echo Local Build"
 }else{
  $protected=Get-Content "$dir\local.dpapi" | ConvertTo-SecureString
  $env:ECHO_SIGN=[Net.NetworkCredential]::new('',$protected).Password
 }
}
if(!$env:ECHO_SIGN){throw 'Set ECHO_SIGN for your release keystore'}
Invoke-BuildTool java -jar "$tools\lib\apksigner.jar" sign --ks $keystore --ks-pass env:ECHO_SIGN --v4-signing-enabled false --out $out "$b\aligned.apk"
Invoke-BuildTool java -jar "$tools\lib\apksigner.jar" verify --verbose $out
}finally{Remove-Item Env:ECHO_SIGN -ErrorAction SilentlyContinue;Pop-Location}
