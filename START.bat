@echo off
rem Opens the GPR interface. It starts empty. Closing the window also closes MATLAB.
if not exist "%~dp0GPRArayuz.m" (
  echo Unpack the whole ZIP file first, then start START.bat from the unpacked folder.
  pause
  exit /b 1
)
set "M="
for /d %%d in ("%ProgramFiles%\MATLAB\R*") do if exist "%%d\bin\matlab.exe" set "M=%%d\bin\matlab.exe"
if not defined M for %%m in (matlab.exe) do set "M=%%~$PATH:m"
if not defined M (
  echo MATLAB was not found. Open MATLAB yourself, go to this folder and type GPRArayuz
  pause
  exit /b 1
)
start "" "%M%" -nosplash -nodesktop -minimize -sd "%~dp0." -r "try, GPRArayuz('cikis'); catch h, disp(getReport(h)); uiwait(errordlg(h.message,'GPR')); end"
