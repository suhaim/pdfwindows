@echo off
echo Building PDF Manipulator Pro for Windows...
echo.

echo Step 1: Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Error installing dependencies!
    pause
    exit /b %errorlevel%
)

echo.
echo Step 2: Building TypeScript...
call npm run build
if %errorlevel% neq 0 (
    echo Error building TypeScript!
    pause
    exit /b %errorlevel%
)

echo.
echo Step 3: Creating Windows installer...
call npm run package
if %errorlevel% neq 0 (
    echo Error creating installer!
    pause
    exit /b %errorlevel%
)

echo.
echo Build complete! Check the dist-app folder for the installer.
echo.
pause