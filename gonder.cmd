@echo off
cd /d "%~dp0"
gh api user --jq .login | findstr /ix "Tuugr4" >nul || goto hata
gh repo view Tuugr4/modelora --json visibility --jq .visibility | findstr /x "PRIVATE" >nul || goto hata
git -c credential.helper= -c "credential.helper=!gh auth git-credential" push https://github.com/Tuugr4/modelora.git main:main || goto hata
echo Gonderildi.
pause
exit /b 0
:hata
echo Hesabi, private depo durumunu ve baglantiyi kontrol edin. Zorla gonderim yapilmadi.
pause
exit /b 1
