$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:PYTHONUTF8='1'
if(Test-Path '../../work/v/Scripts/python.exe'){
 $python=(Resolve-Path '../../work/v/Scripts/python.exe').Path
 $env:MODELS=(Resolve-Path '../../work/models').Path
}else{
 if(!(Test-Path '.venv/Scripts/python.exe')){py -3.12 -m venv .venv}
 $python='.venv/Scripts/python.exe'
 & $python -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cu128
 if($LASTEXITCODE){throw 'Torch install failed'}
 & $python -m pip install transformers==4.57.6 accelerate psutil
 if($LASTEXITCODE){throw 'Dependencies failed'}
}
& $python download.py HuggingFaceTB/SmolLM2-135M-Instruct HuggingFaceTB/SmolLM2-360M-Instruct LiquidAI/LFM2-350M tiiuae/Falcon-H1-Tiny-90M-Instruct
if($LASTEXITCODE){throw 'Download failed'}
& $python overnight.py
exit $LASTEXITCODE
