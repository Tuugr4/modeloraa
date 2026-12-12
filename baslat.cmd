@echo off
cd /d "%~dp0"
set "PATH=C:\xampp\php;%PATH%"
php -S 127.0.0.1:8127 -t public
pause
