import { PDFService } from '../src/services/PDFService';
import { PDFDocument } from 'pdf-lib';
import * as fs from 'fs';
import * as path from 'path';

jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    stat: jest.fn(),
    mkdir: jest.fn()
  },
  existsSync: jest.fn()
}));

describe('PDFService', () => {
  let pdfService: PDFService;
  let mockPDFDoc: jest.Mocked<PDFDocument>;

  beforeEach(() => {
    pdfService = new PDFService();
    jest.clearAllMocks();

    mockPDFDoc = {
      getPageCount: jest.fn().mockReturnValue(10),
      getPage: jest.fn().mockReturnValue({
        getRotation: jest.fn().mockReturnValue({ angle: 0 }),
        setRotation: jest.fn()
      }),
      getPageIndices: jest.fn().mockReturnValue([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
      copyPages: jest.fn(),
      addPage: jest.fn(),
      save: jest.fn().mockResolvedValue(new Uint8Array()),
      getTitle: jest.fn().mockReturnValue('Test PDF'),
      getAuthor: jest.fn().mockReturnValue('Test Author'),
      getSubject: jest.fn().mockReturnValue('Test Subject'),
      getCreator: jest.fn().mockReturnValue('Test Creator'),
      getProducer: jest.fn().mockReturnValue('Test Producer'),
      getCreationDate: jest.fn().mockReturnValue(new Date()),
      getModificationDate: jest.fn().mockReturnValue(new Date())
    } as any;

    (PDFDocument.load as jest.Mock) = jest.fn().mockResolvedValue(mockPDFDoc);
    (PDFDocument.create as jest.Mock) = jest.fn().mockResolvedValue(mockPDFDoc);
  });

  describe('loadPDF', () => {
    it('should load a PDF from file path', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);

      const result = await pdfService.loadPDF('/test/path.pdf');

      expect(fs.promises.readFile).toHaveBeenCalledWith('/test/path.pdf');
      expect(PDFDocument.load).toHaveBeenCalledWith(mockPdfBytes);
      expect(result).toBe(mockPDFDoc);
    });
  });

  describe('savePDF', () => {
    it('should save a PDF to file path', async () => {
      await pdfService.savePDF(mockPDFDoc, '/output/path.pdf');

      expect(mockPDFDoc.save).toHaveBeenCalled();
      expect(fs.promises.writeFile).toHaveBeenCalledWith('/output/path.pdf', expect.any(Uint8Array));
    });
  });

  describe('getMetadata', () => {
    it('should return PDF metadata', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      (fs.promises.stat as jest.Mock).mockResolvedValue({ size: 12345 });

      const metadata = await pdfService.getMetadata('/test/path.pdf');

      expect(metadata).toEqual({
        pageCount: 10,
        fileSize: 12345,
        title: 'Test PDF',
        author: 'Test Author',
        subject: 'Test Subject',
        creator: 'Test Creator',
        producer: 'Test Producer',
        creationDate: expect.any(Date),
        modificationDate: expect.any(Date)
      });
    });
  });

  describe('rotatePDF', () => {
    it('should rotate all pages', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);

      const result = await pdfService.rotatePDF('/input.pdf', '/output.pdf', {
        degrees: 90,
        pages: 'all'
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully rotated 10 page(s)');
      expect(mockPDFDoc.getPage).toHaveBeenCalledTimes(10);
    });

    it('should rotate specific pages', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);

      const result = await pdfService.rotatePDF('/input.pdf', '/output.pdf', {
        degrees: 180,
        pages: [1, 3, 5]
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully rotated 3 page(s)');
      expect(mockPDFDoc.getPage).toHaveBeenCalledTimes(3);
    });

    it('should handle rotation errors', async () => {
      (fs.promises.readFile as jest.Mock).mockRejectedValue(new Error('File not found'));

      const result = await pdfService.rotatePDF('/input.pdf', '/output.pdf', {
        degrees: 90,
        pages: 'all'
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to rotate PDF');
    });
  });

  describe('extractPages', () => {
    it('should extract specific pages', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}, {}, {}] as any);

      const result = await pdfService.extractPages('/input.pdf', {
        pages: [1, 3, 5],
        outputPath: '/output.pdf'
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully extracted 3 page(s)');
      expect(mockPDFDoc.copyPages).toHaveBeenCalledWith(mockPDFDoc, [0, 2, 4]);
    });

    it('should extract page ranges', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}, {}, {}] as any);

      const result = await pdfService.extractPages('/input.pdf', {
        pages: [{ start: 2, end: 4 }],
        outputPath: '/output.pdf'
      });

      expect(result.success).toBe(true);
      expect(mockPDFDoc.copyPages).toHaveBeenCalledWith(mockPDFDoc, [1, 2, 3]);
    });
  });

  describe('mergePDFs', () => {
    it('should merge multiple PDFs', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}, {}, {}] as any);

      const result = await pdfService.mergePDFs({
        inputPaths: ['/pdf1.pdf', '/pdf2.pdf'],
        outputPath: '/merged.pdf'
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully merged 2 PDF(s)');
      expect(PDFDocument.load).toHaveBeenCalledTimes(2);
    });
  });

  describe('splitPDF', () => {
    beforeEach(() => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
    });

    it('should split PDF into individual pages', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}] as any);

      const result = await pdfService.splitPDF({
        inputPath: '/input.pdf',
        outputDirectory: '/output',
        mode: 'individual'
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully split PDF into 10 file(s)');
      expect(mockPDFDoc.copyPages).toHaveBeenCalledTimes(10);
    });

    it('should split PDF by page count', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}, {}, {}] as any);

      const result = await pdfService.splitPDF({
        inputPath: '/input.pdf',
        outputDirectory: '/output',
        mode: 'pages',
        value: 3
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully split PDF into 4 file(s)');
    });

    it('should split PDF at specific pages', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}, {}] as any);

      const result = await pdfService.splitPDF({
        inputPath: '/input.pdf',
        outputDirectory: '/output',
        mode: 'specific',
        value: [3, 6]
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully split PDF into 3 file(s)');
    });
  });

  describe('reorderPages', () => {
    it('should reorder pages', async () => {
      const mockPdfBytes = new Uint8Array([1, 2, 3]);
      (fs.promises.readFile as jest.Mock).mockResolvedValue(mockPdfBytes);
      mockPDFDoc.copyPages.mockResolvedValue([{}, {}, {}] as any);

      const result = await pdfService.reorderPages({
        inputPath: '/input.pdf',
        pageOrder: [3, 1, 2],
        outputPath: '/output.pdf'
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully reordered 3 page(s)');
      expect(mockPDFDoc.copyPages).toHaveBeenCalledWith(mockPDFDoc, [2, 0, 1]);
    });
  });
});