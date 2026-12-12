@echo off
cd /d "%~dp0"
set "PATH=C:\xampp\php;%PATH%"
if not exist storage\tmp mkdir storage\tmp
php -d "upload_tmp_dir=%CD%\storage\tmp" -d "sys_temp_dir=%CD%\storage\tmp" -S 127.0.0.1:8127 -t public
pause
