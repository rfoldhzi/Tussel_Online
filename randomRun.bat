:loop
set /a timeout=%RANDOM% * 21 / 32768 + 20
timeout %timeout%
start "New Window" cmd /c run.bat
goto :loop