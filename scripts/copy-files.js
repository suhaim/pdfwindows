const fs = require('fs');
const path = require('path');

// Create dist/renderer directory if it doesn't exist
const distRendererPath = path.join(__dirname, '..', 'dist', 'renderer');
fs.mkdirSync(distRendererPath, { recursive: true });

// Copy HTML and CSS files from src/renderer to dist/renderer
const srcRendererPath = path.join(__dirname, '..', 'src', 'renderer');

// Get all HTML and CSS files
const files = fs.readdirSync(srcRendererPath).filter(file => 
  file.endsWith('.html') || file.endsWith('.css')
);

// Copy each file
files.forEach(file => {
  const srcFile = path.join(srcRendererPath, file);
  const destFile = path.join(distRendererPath, file);
  fs.copyFileSync(srcFile, destFile);
  console.log(`Copied ${file} to dist/renderer/`);
});

console.log('File copying complete!');