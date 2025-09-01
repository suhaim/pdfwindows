const fs = require('fs');
const path = require('path');

console.log('Preparing installer configuration...');

// Ensure dist directory exists
if (!fs.existsSync('dist')) {
  console.error('Error: dist directory not found. Run "npm run build" first.');
  process.exit(1);
}

// Create a simple icon placeholder if it doesn't exist
const iconPath = path.join(__dirname, 'assets', 'icon.ico');
if (!fs.existsSync(iconPath)) {
  console.log('Creating placeholder icon...');
  fs.mkdirSync(path.dirname(iconPath), { recursive: true });
  
  // Create a simple 1x1 pixel ICO file (minimal valid ICO)
  const icoHeader = Buffer.from([
    0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 32, 0, 30, 0, 0, 0, 22, 0, 0, 0,
    40, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255
  ]);
  fs.writeFileSync(iconPath, icoHeader);
}

// Update package.json for production
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
packageJson.build.asar = true;
packageJson.build.compression = 'maximum';

// Add file associations
packageJson.build.fileAssociations = [{
  ext: 'pdf',
  name: 'PDF Document',
  description: 'Portable Document Format',
  role: 'Editor'
}];

fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));

console.log('Installer preparation complete!');
console.log('\nTo build on Windows:');
console.log('1. Transfer this project to a Windows machine');
console.log('2. Run: npm install');
console.log('3. Run: npm run package');
console.log('\nOr use GitHub Actions for automated builds.');