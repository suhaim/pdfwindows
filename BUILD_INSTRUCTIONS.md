# Build Instructions for Windows Installer

## Prerequisites
- Windows 10 or Windows 11
- Node.js 16+ (https://nodejs.org/)
- Git (optional, for cloning)

## Option 1: Quick Build (Recommended)

1. Copy the entire project folder to your Windows machine
2. Open Command Prompt as Administrator
3. Navigate to the project folder
4. Run the build script:
   ```cmd
   build-windows.bat
   ```

The installer will be created in the `dist-app` folder.

## Option 2: Manual Build

1. Install dependencies:
   ```cmd
   npm install
   ```

2. Build the TypeScript code:
   ```cmd
   npm run build
   ```

3. Create the installer:
   ```cmd
   npm run package
   ```

## Option 3: GitHub Actions (Automated)

If you push this code to GitHub:
1. The workflow in `.github/workflows/build.yml` will automatically build the installer
2. Check the "Actions" tab in your repository
3. Download the installer from the workflow artifacts

## Build Output

The build process creates two types of installers in the `dist-app` folder:

1. **NSIS Installer** (`PDF-Manipulator-Pro-Setup-1.0.0.exe`)
   - Standard Windows installer
   - Allows choosing installation directory
   - Creates Start Menu shortcuts
   - Creates Desktop shortcut

2. **Portable Version** (`PDF-Manipulator-Pro-Portable.exe`)
   - No installation required
   - Can run from USB drive
   - Keeps all data in the same folder

## Troubleshooting

### "npm: command not found"
- Make sure Node.js is installed
- Restart Command Prompt after installation

### Build fails with permission errors
- Run Command Prompt as Administrator
- Disable antivirus temporarily during build

### "Cannot find module" errors
- Delete `node_modules` folder
- Delete `package-lock.json`
- Run `npm install` again

### Installer won't run
- Check Windows Defender SmartScreen
- Right-click the installer and select "Run anyway"

## Code Signing (Optional)

For distribution without security warnings:
1. Obtain a code signing certificate
2. Add to package.json:
   ```json
   "build": {
     "win": {
       "certificateFile": "path/to/certificate.pfx",
       "certificatePassword": "password"
     }
   }
   ```

## Distribution

After building:
1. Test the installer on a clean Windows machine
2. Upload to your distribution platform
3. Consider using auto-updater for future versions