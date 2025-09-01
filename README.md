# PDF Manipulator Pro

A desktop application for Windows that enables users to perform various manipulation operations on PDF files without requiring expensive software.

## Features

### MVP Features (Implemented)
- **Page Rotation**: Rotate individual pages or all pages by 90°, 180°, or 270°
- **Page Extraction**: Extract specific pages or page ranges from PDFs
- **PDF Merging**: Combine multiple PDF files into one
- **PDF Splitting**: Split PDFs into individual pages, by page count, or at specific points
- **Page Reordering**: Drag-and-drop to rearrange pages within a PDF

## Installation

### Prerequisites
- Node.js 16 or higher (https://nodejs.org/)
- Windows 10 (version 1903+) or Windows 11

### Quick Start

1. Clone or download this repository
2. Open Command Prompt in the project directory
3. Run the installation:
   ```cmd
   npm install
   npm run build
   npm start
   ```

### Building the Installer

To create a Windows installer (.exe):

```cmd
# On Windows, simply run:
build-windows.bat

# Or manually:
npm install
npm run build
npm run package
```

The installer will be created in the `dist-app` folder.

## Development

### Project Structure
```
pdfwindows/
├── src/
│   ├── main/          # Electron main process
│   ├── renderer/      # UI components
│   ├── services/      # PDF manipulation logic
│   └── types/         # TypeScript definitions
├── tests/             # Unit tests
├── dist/              # Compiled JavaScript
└── dist-app/          # Built installers
```

### Available Scripts
- `npm start` - Run the application
- `npm run dev` - Run in development mode
- `npm run build` - Build TypeScript files
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run package` - Create Windows installer

## Usage

1. **Open PDF**: Drag and drop a PDF file or click "Browse Files"
2. **Select Operation**: Choose from the available operations
3. **Configure**: Set options for your selected operation
4. **Execute**: Click the action button to process
5. **Save**: Choose where to save the result

## Technical Stack

- **Electron**: Desktop application framework
- **TypeScript**: Type-safe JavaScript
- **pdf-lib**: PDF manipulation library
- **Jest**: Testing framework

## Building from Source

### On Windows:
1. Install Node.js and npm
2. Clone the repository
3. Run `build-windows.bat`

### Cross-Platform Build (Advanced):
While the app is designed for Windows, you can build it on other platforms:
- **macOS**: Install Wine and mono for Windows builds
- **Linux**: Use electron-builder with Wine

## Troubleshooting

### Common Issues

1. **"Cannot find module" error**
   - Run `npm install` again
   - Delete `node_modules` and reinstall

2. **Build fails**
   - Ensure Node.js is properly installed
   - Run Command Prompt as Administrator

3. **PDF operations fail**
   - Check file permissions
   - Ensure PDF is not corrupted
   - Try with a different PDF

## License

ISC License

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## Support

For issues and feature requests, please create an issue in the repository.