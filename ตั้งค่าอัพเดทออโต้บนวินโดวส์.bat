@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo ===============================================================
echo  ⏰ PUBG SIAM - ตั้งค่าซิงก์สต็อกจีนอัตโนมัติบน Windows
echo ===============================================================
echo.
echo ระบบนี้จะตั้งเวลาให้ Windows รัน "อัพเดทสต็อกจีน.bat --auto"
echo วันละ 2 รอบอัตโนมัติ (เวลา 03:00 น. และ 15:00 น. ขณะเปิดเครื่อง)
echo โดยไม่ต้องพึ่ง GitHub Actions และไม่เปลืองโควตา Vercel เกินจำเป็น
echo.

set "BAT_PATH=%~dp0อัพเดทสต็อกจีน.bat"

schtasks /Create /TN "PUBG_SIAM_SyncChina_Morning" /TR "cmd /c \"\"%BAT_PATH%\" --auto\"" /SC DAILY /ST 03:00 /F
schtasks /Create /TN "PUBG_SIAM_SyncChina_Afternoon" /TR "cmd /c \"\"%BAT_PATH%\" --auto\"" /SC DAILY /ST 15:00 /F

echo.
if %errorlevel% equ 0 (
    echo ✅ ตั้งค่าตารางซิงก์อัตโนมัติบน Windows สำเร็จแล้ว!
    echo    - รอบที่ 1: ทุกวัน เวลา 03:00 น.
    echo    - รอบที่ 2: ทุกวัน เวลา 15:00 น.
    echo    (หากต้องการยกเลิก ให้เปิด Task Scheduler แล้วลบ PUBG_SIAM_SyncChina)
) else (
    echo ⚠️ หากขึ้น Access Denied กรุณาคลิกขวาไฟล์นี้แล้วเลือก "Run as administrator" ครับ
)
echo.
pause
