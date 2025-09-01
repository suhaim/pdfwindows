#!/bin/bash

echo "Pushing to GitHub..."

# Try with gh if available
if command -v gh &> /dev/null; then
    echo "Using GitHub CLI..."
    gh repo sync --force || {
        echo "gh sync failed, trying regular git push..."
        git push -u origin main
    }
else
    echo "GitHub CLI not authenticated, using regular git..."
    git push -u origin main
fi

echo "If this fails, please run one of these:"
echo "1. gh auth login (and complete the authentication)"
echo "2. Use a Personal Access Token with: git push -u origin main"
echo "3. Upload files directly at: https://github.com/suhaim/pdfwindows"