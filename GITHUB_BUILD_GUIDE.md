# Building Windows EXE with GitHub Actions (Free)

## Quick Setup (5 minutes)

### 1. Create GitHub Repository
```bash
# Initialize git in your project
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - PDF Manipulator Pro"

# Create repository on GitHub.com, then:
git remote add origin https://github.com/YOUR_USERNAME/pdfwindows.git
git push -u origin main
```

### 2. The Build Will Start Automatically!
- Go to your repository on GitHub
- Click the "Actions" tab
- You'll see "Build Windows Installer" running
- Wait ~5-10 minutes

### 3. Download Your Installer
- Click on the completed workflow run
- Scroll to "Artifacts" section
- Download "windows-installer"
- Extract the ZIP to find your .exe files!

## What You Get
- `PDF-Manipulator-Pro-Setup-1.0.0.exe` - Full installer
- `PDF-Manipulator-Pro-Portable.exe` - Portable version

## Alternative: Manual Trigger

If you want to build without pushing code:
1. Go to Actions tab
2. Click "Build Windows Installer"
3. Click "Run workflow"
4. Select branch and click "Run workflow"

## Cost
- **FREE** for public repositories
- **FREE** for private repos (2,000 minutes/month)
- Each build takes ~5 minutes

## Automatic Releases

The workflow also creates GitHub Releases automatically when you push to main branch. Check the "Releases" section of your repo!

## Troubleshooting

### Build fails?
- Check the Actions tab for error logs
- Usually it's a missing dependency

### Can't download artifact?
- Make sure you're logged into GitHub
- Artifacts expire after 7 days

### Want to test locally first?
```bash
npm test
npm run lint
```

## Pro Tips

1. **Version Bumping**: Update version in package.json before pushing
2. **Release Notes**: The GitHub Release will be created automatically
3. **Code Signing**: Add secrets in Settings → Secrets for certificates

That's it! No Windows machine needed! 🎉