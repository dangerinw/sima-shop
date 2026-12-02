@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo =======================================================
echo  🇨🇳 PUBG SIAM - ระบบซิงก์สต็อกคลังจีนอัตโนมัติ
echo =======================================================
echo.
echo กำลังดึงข้อมูลไอดีจากร้านจีนทั้ง 3 ร้าน (XueGaoKK, XF, XMGG)...
echo คัดไอดีราคาต่ำกว่า 500 บาทออกทั้งหมด + ล้างไอดีที่ขายแล้ว...
echo.

node scripts/syncChinaStock.js --all

if %errorlevel% neq 0 (
    echo.
    echo ❌ เกิดข้อผิดพลาดในการดึงข้อมูล กรุณาตรวจสอบอินเทอร์เน็ต
    if /i not "%~1"=="--auto" pause
    exit /b %errorlevel%
)

node scripts/sanitizeRankReadyAccounts.js

echo.
echo 🚀 กำลังอัปเดตไฟล์ขึ้นระบบและ Deploy บน Vercel...
git add new-react-app/public/data/china_stock.json
git diff --cached --quiet
if %errorlevel% equ 0 (
    echo ℹ️ สต็อกเหมือนเดิม ไม่มีรายการเปลี่ยนแปลง ไม่จำเป็นต้อง Deploy ใหม่
    if /i not "%~1"=="--auto" pause
    exit /b 0
)

git commit -m "chore(stock): sync fresh live China inventory"
git push origin main

echo.
echo =======================================================
echo  ✅ ซิงก์สต็อกและส่งขึ้นเว็บเรียบร้อยแล้ว!
echo  🌐 เว็บไซต์: https://siamshop-th.vercel.app/
echo =======================================================
echo.
if /i not "%~1"=="--auto" pause
