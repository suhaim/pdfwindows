import { PDFDocument, degrees, PDFPage } from 'pdf-lib';
import * as fs from 'fs';
import * as path from 'path';
import {
  PDFOperationResult,
  RotationOptions,
  ExtractionOptions,
  MergeOptions,
  SplitOptions,
  ReorderOptions,
  PDFMetadata,
  PageRange
} from '../types';

export class PDFService {
  
  async loadPDF(filePath: string): Promise<PDFDocument> {
    const existingPdfBytes = await fs.promises.readFile(filePath);
    return await PDFDocument.load(existingPdfBytes);
  }

  async savePDF(pdfDoc: PDFDocument, outputPath: string): Promise<void> {
    const pdfBytes = await pdfDoc.save();
    await fs.promises.writeFile(outputPath, pdfBytes);
  }

  async getMetadata(filePath: string): Promise<PDFMetadata> {
    const pdfDoc = await this.loadPDF(filePath);
    const stats = await fs.promises.stat(filePath);
    
    return {
      pageCount: pdfDoc.getPageCount(),
      fileSize: stats.size,
      title: pdfDoc.getTitle(),
      author: pdfDoc.getAuthor(),
      subject: pdfDoc.getSubject(),
      creator: pdfDoc.getCreator(),
      producer: pdfDoc.getProducer(),
      creationDate: pdfDoc.getCreationDate(),
      modificationDate: pdfDoc.getModificationDate()
    };
  }

  async rotatePDF(filePath: string, outputPath: string, options: RotationOptions): Promise<PDFOperationResult> {
    try {
      const pdfDoc = await this.loadPDF(filePath);
      const pageCount = pdfDoc.getPageCount();
      const pagesToRotate = options.pages === 'all' 
        ? Array.from({ length: pageCount }, (_, i) => i)
        : (options.pages as number[]).map(p => p - 1);

      for (const pageIndex of pagesToRotate) {
        if (pageIndex >= 0 && pageIndex < pageCount) {
          const page = pdfDoc.getPage(pageIndex);
          const currentRotation = page.getRotation().angle;
          page.setRotation(degrees(currentRotation + options.degrees));
        }
      }

      await this.savePDF(pdfDoc, outputPath);
      
      return {
        success: true,
        filePath: outputPath,
        message: `Successfully rotated ${pagesToRotate.length} page(s)`
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to rotate PDF: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  async extractPages(filePath: string, options: ExtractionOptions): Promise<PDFOperationResult> {
    try {
      const srcDoc = await this.loadPDF(filePath);
      const pdfDoc = await PDFDocument.create();
      
      const pagesToExtract: number[] = [];
      
      for (const item of options.pages) {
        if (typeof item === 'number') {
          pagesToExtract.push(item - 1);
        } else if ('start' in item && 'end' in item) {
          for (let i = item.start - 1; i < item.end; i++) {
            pagesToExtract.push(i);
          }
        }
      }

      const copiedPages = await pdfDoc.copyPages(srcDoc, pagesToExtract);
      copiedPages.forEach(page => pdfDoc.addPage(page));

      await this.savePDF(pdfDoc, options.outputPath);
      
      return {
        success: true,
        filePath: options.outputPath,
        message: `Successfully extracted ${copiedPages.length} page(s)`
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to extract pages: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  async mergePDFs(options: MergeOptions): Promise<PDFOperationResult> {
    try {
      const pdfDoc = await PDFDocument.create();
      let totalPages = 0;

      for (const inputPath of options.inputPaths) {
        const srcDoc = await this.loadPDF(inputPath);
        const pages = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
        pages.forEach(page => pdfDoc.addPage(page));
        totalPages += pages.length;
      }

      await this.savePDF(pdfDoc, options.outputPath);
      
      return {
        success: true,
        filePath: options.outputPath,
        message: `Successfully merged ${options.inputPaths.length} PDF(s) with ${totalPages} total page(s)`
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to merge PDFs: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  async splitPDF(options: SplitOptions): Promise<PDFOperationResult> {
    try {
      const srcDoc = await this.loadPDF(options.inputPath);
      const pageCount = srcDoc.getPageCount();
      const outputFiles: string[] = [];

      if (!fs.existsSync(options.outputDirectory)) {
        await fs.promises.mkdir(options.outputDirectory, { recursive: true });
      }

      const baseName = path.basename(options.inputPath, '.pdf');

      switch (options.mode) {
        case 'individual': {
          for (let i = 0; i < pageCount; i++) {
            const pdfDoc = await PDFDocument.create();
            const [copiedPage] = await pdfDoc.copyPages(srcDoc, [i]);
            pdfDoc.addPage(copiedPage);
            
            const outputPath = path.join(options.outputDirectory, `${baseName}_page_${i + 1}.pdf`);
            await this.savePDF(pdfDoc, outputPath);
            outputFiles.push(outputPath);
          }
          break;
        }

        case 'pages': {
          const pagesPerFile = options.value as number;
          let fileIndex = 1;
          
          for (let i = 0; i < pageCount; i += pagesPerFile) {
            const pdfDoc = await PDFDocument.create();
            const endPage = Math.min(i + pagesPerFile, pageCount);
            const pageIndices = Array.from({ length: endPage - i }, (_, idx) => i + idx);
            
            const copiedPages = await pdfDoc.copyPages(srcDoc, pageIndices);
            copiedPages.forEach(page => pdfDoc.addPage(page));
            
            const outputPath = path.join(options.outputDirectory, `${baseName}_part_${fileIndex}.pdf`);
            await this.savePDF(pdfDoc, outputPath);
            outputFiles.push(outputPath);
            fileIndex++;
          }
          break;
        }

        case 'specific': {
          const splitPoints = options.value as number[];
          let startPage = 0;
          let fileIndex = 1;
          
          for (const splitPoint of [...splitPoints, pageCount]) {
            if (startPage < splitPoint) {
              const pdfDoc = await PDFDocument.create();
              const pageIndices = Array.from({ length: splitPoint - startPage }, (_, idx) => startPage + idx);
              
              const copiedPages = await pdfDoc.copyPages(srcDoc, pageIndices);
              copiedPages.forEach(page => pdfDoc.addPage(page));
              
              const outputPath = path.join(options.outputDirectory, `${baseName}_part_${fileIndex}.pdf`);
              await this.savePDF(pdfDoc, outputPath);
              outputFiles.push(outputPath);
              
              startPage = splitPoint;
              fileIndex++;
            }
          }
          break;
        }
      }

      return {
        success: true,
        message: `Successfully split PDF into ${outputFiles.length} file(s)`
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to split PDF: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  async reorderPages(options: ReorderOptions): Promise<PDFOperationResult> {
    try {
      const srcDoc = await this.loadPDF(options.inputPath);
      const pdfDoc = await PDFDocument.create();
      
      const pageIndices = options.pageOrder.map(p => p - 1);
      const copiedPages = await pdfDoc.copyPages(srcDoc, pageIndices);
      copiedPages.forEach(page => pdfDoc.addPage(page));

      await this.savePDF(pdfDoc, options.outputPath);
      
      return {
        success: true,
        filePath: options.outputPath,
        message: `Successfully reordered ${pageIndices.length} page(s)`
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to reorder pages: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
}