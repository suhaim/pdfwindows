import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import { PDFService } from '../services/PDFService';
import {
  RotationOptions,
  ExtractionOptions,
  MergeOptions,
  SplitOptions,
  ReorderOptions
} from '../types';

let mainWindow: BrowserWindow | null = null;
const pdfService = new PDFService();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadFile(path.join(__dirname, '../../src/renderer/index.html'));
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: [
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('dialog:openFiles', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle('dialog:saveFile', async (_, defaultName?: string) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    defaultPath: defaultName,
    filters: [
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  return result.canceled ? null : result.filePath;
});

ipcMain.handle('dialog:selectDirectory', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory']
  });
  
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('pdf:getMetadata', async (_, filePath: string) => {
  try {
    return await pdfService.getMetadata(filePath);
  } catch (error) {
    throw new Error(`Failed to get metadata: ${error instanceof Error ? error.message : String(error)}`);
  }
});

ipcMain.handle('pdf:rotate', async (_, filePath: string, outputPath: string, options: RotationOptions) => {
  return await pdfService.rotatePDF(filePath, outputPath, options);
});

ipcMain.handle('pdf:extract', async (_, filePath: string, options: ExtractionOptions) => {
  return await pdfService.extractPages(filePath, options);
});

ipcMain.handle('pdf:merge', async (_, options: MergeOptions) => {
  return await pdfService.mergePDFs(options);
});

ipcMain.handle('pdf:split', async (_, options: SplitOptions) => {
  return await pdfService.splitPDF(options);
});

ipcMain.handle('pdf:reorder', async (_, options: ReorderOptions) => {
  return await pdfService.reorderPages(options);
});