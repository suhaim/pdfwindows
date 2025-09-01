import { contextBridge, ipcRenderer } from 'electron';
import {
  PDFMetadata,
  PDFOperationResult,
  RotationOptions,
  ExtractionOptions,
  MergeOptions,
  SplitOptions,
  ReorderOptions
} from '../types';

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  openFiles: () => ipcRenderer.invoke('dialog:openFiles'),
  saveFile: (defaultName?: string) => ipcRenderer.invoke('dialog:saveFile', defaultName),
  selectDirectory: () => ipcRenderer.invoke('dialog:selectDirectory'),
  
  pdf: {
    getMetadata: (filePath: string): Promise<PDFMetadata> => 
      ipcRenderer.invoke('pdf:getMetadata', filePath),
    
    rotate: (filePath: string, outputPath: string, options: RotationOptions): Promise<PDFOperationResult> => 
      ipcRenderer.invoke('pdf:rotate', filePath, outputPath, options),
    
    extract: (filePath: string, options: ExtractionOptions): Promise<PDFOperationResult> => 
      ipcRenderer.invoke('pdf:extract', filePath, options),
    
    merge: (options: MergeOptions): Promise<PDFOperationResult> => 
      ipcRenderer.invoke('pdf:merge', options),
    
    split: (options: SplitOptions): Promise<PDFOperationResult> => 
      ipcRenderer.invoke('pdf:split', options),
    
    reorder: (options: ReorderOptions): Promise<PDFOperationResult> => 
      ipcRenderer.invoke('pdf:reorder', options)
  }
});