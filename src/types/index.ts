export interface PDFOperationResult {
  success: boolean;
  filePath?: string;
  error?: string;
  message?: string;
}

export interface PageRange {
  start: number;
  end: number;
}

export interface RotationOptions {
  degrees: 0 | 90 | 180 | 270;
  pages?: number[] | 'all';
}

export interface ExtractionOptions {
  pages: number[] | PageRange[];
  outputPath: string;
}

export interface MergeOptions {
  inputPaths: string[];
  outputPath: string;
}

export interface SplitOptions {
  inputPath: string;
  outputDirectory: string;
  mode: 'pages' | 'size' | 'specific' | 'individual';
  value?: number | number[];
}

export interface ReorderOptions {
  inputPath: string;
  pageOrder: number[];
  outputPath: string;
}

export interface PDFMetadata {
  pageCount: number;
  fileSize: number;
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
}