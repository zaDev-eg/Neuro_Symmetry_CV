@echo off
setlocal
cd /d "%~dp0"

if not exist "app\.env" (
    echo [ERROR] app\.env not found.
    echo Copy app\.env.example to app\.env, then set DOCTOR_EMAIL, DOCTOR_PASSWORD and JWT_SECRET_KEY.
    pause
    exit /b 1
)

findstr /B /I /R "^JWT_SECRET_KEY=..*" "app\.env" >nul
if errorlevel 1 (
    echo [ERROR] JWT_SECRET_KEY is empty in app\.env.
    pause
    exit /b 1
)
findstr /B /I /R "^DOCTOR_EMAIL=..*" "app\.env" >nul
if errorlevel 1 (
    echo [ERROR] DOCTOR_EMAIL is empty in app\.env.
    pause
    exit /b 1
)
findstr /B /I /R "^DOCTOR_PASSWORD=..*" "app\.env" >nul
if errorlevel 1 (
    echo [ERROR] DOCTOR_PASSWORD is empty in app\.env.
    pause
    exit /b 1
)

powershell -NoProfile -Command "$code = if (Test-NetConnection 127.0.0.1 -Port 8001 -InformationLevel Quiet) { 0 } else { 1 }; exit $code"
if errorlevel 1 (
    start "Neuro-Symmetry Backend (8001)" cmd /k "cd /d ""%~dp0"" && python -m uvicorn app.src.main:app --host 127.0.0.1 --port 8001"
) else (
    echo [INFO] Backend is already running on port 8001.
)

powershell -NoProfile -Command "$ok=$false; for($i=0;$i -lt 30;$i++){if(Test-NetConnection 127.0.0.1 -Port 8001 -InformationLevel Quiet){$ok=$true;break}; Start-Sleep -Milliseconds 500}; exit $(if($ok){0}else{1})"
if errorlevel 1 (
    echo [ERROR] Backend did not start. Check the backend window for Python or configuration errors.
    pause
    exit /b 1
)

powershell -NoProfile -Command "$code = if (Test-NetConnection 127.0.0.1 -Port 5500 -InformationLevel Quiet) { 0 } else { 1 }; exit $code"
if errorlevel 1 (
    start "Neuro-Symmetry Frontend (5500)" cmd /k "cd /d ""%~dp0"" && python frontend\server.py"
) else (
    echo [INFO] Frontend is already running on port 5500.
)

start "" "http://127.0.0.1:5500/login.html"
echo Backend and frontend startup complete.
endlocal
