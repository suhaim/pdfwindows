export {};

declare global {
  interface Window {
    electronAPI: {
      openFile: () => Promise<string | null>;
      openFiles: () => Promise<string[]>;
      saveFile: (defaultName?: string) => Promise<string | null>;
      selectDirectory: () => Promise<string | null>;
      pdf: {
        getMetadata: (filePath: string) => Promise<any>;
        rotate: (filePath: string, outputPath: string, options: any) => Promise<any>;
        extract: (filePath: string, options: any) => Promise<any>;
        merge: (options: any) => Promise<any>;
        split: (options: any) => Promise<any>;
        reorder: (options: any) => Promise<any>;
      };
    };
  }
}