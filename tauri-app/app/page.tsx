'use client';

import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';

interface PDFMetadata {
  page_count: number;
  file_size: number;
  title?: string;
  author?: string;
}

interface OperationResult {
  success: boolean;
  message?: string;
  error?: string;
  file_path?: string;
}

export default function Home() {
  const [currentFile, setCurrentFile] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<PDFMetadata | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedOperation, setSelectedOperation] = useState<string | null>(null);

  const selectPDF = async () => {
    const selected = await open({
      multiple: false,
      filters: [{
        name: 'PDF',
        extensions: ['pdf']
      }]
    });
    
    if (selected && typeof selected === 'string') {
      setCurrentFile(selected);
      try {
        const meta = await invoke<PDFMetadata>('get_pdf_metadata', { filePath: selected });
        setMetadata(meta);
      } catch (error) {
        console.error('Error getting metadata:', error);
      }
    }
  };

  const rotatePDF = async (degrees: number) => {
    if (!currentFile) return;
    
    const outputPath = await save({
      defaultPath: 'rotated.pdf',
      filters: [{
        name: 'PDF',
        extensions: ['pdf']
      }]
    });
    
    if (outputPath) {
      setLoading(true);
      try {
        const result = await invoke<OperationResult>('rotate_pdf', {
          filePath: currentFile,
          outputPath,
          options: { degrees, pages: null }
        });
        
        alert(result.success ? result.message : result.error);
      } catch (error) {
        alert('Error rotating PDF: ' + error);
      }
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-8">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl font-bold">PDF Manipulator Pro</h1>
          <p className="text-xl mt-2">Tauri + Next.js Edition</p>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {!currentFile ? (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <svg className="w-24 h-24 mx-auto mb-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <button
              onClick={selectPDF}
              className="bg-indigo-600 text-white px-8 py-3 rounded-lg text-lg hover:bg-indigo-700 transition"
            >
              Select PDF File
            </button>
          </div>
        ) : (
          <div>
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-2xl font-semibold mb-4">File Information</h2>
              <p className="text-gray-600">File: {currentFile.split('/').pop()}</p>
              {metadata && (
                <p className="text-gray-600">Pages: {metadata.page_count} | Size: {(metadata.file_size / 1024 / 1024).toFixed(2)} MB</p>
              )}
              <button
                onClick={() => {
                  setCurrentFile(null);
                  setMetadata(null);
                  setSelectedOperation(null);
                }}
                className="mt-4 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition"
              >
                Clear Selection
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <OperationCard
                title="Rotate Pages"
                description="Rotate pages by 90°, 180°, or 270°"
                icon="🔄"
                onClick={() => setSelectedOperation('rotate')}
              />
              
              <OperationCard
                title="Extract Pages"
                description="Extract specific pages from PDF"
                icon="📄"
                onClick={() => setSelectedOperation('extract')}
              />
              
              <OperationCard
                title="Merge PDFs"
                description="Combine multiple PDFs into one"
                icon="🔗"
                onClick={() => setSelectedOperation('merge')}
              />
              
              <OperationCard
                title="Split PDF"
                description="Split PDF into multiple files"
                icon="✂️"
                onClick={() => setSelectedOperation('split')}
              />
              
              <OperationCard
                title="Reorder Pages"
                description="Rearrange pages within PDF"
                icon="📑"
                onClick={() => setSelectedOperation('reorder')}
              />
            </div>

            {selectedOperation === 'rotate' && (
              <div className="mt-8 bg-white rounded-lg shadow p-6">
                <h3 className="text-xl font-semibold mb-4">Rotate PDF</h3>
                <div className="space-x-4">
                  <button
                    onClick={() => rotatePDF(90)}
                    disabled={loading}
                    className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    Rotate 90°
                  </button>
                  <button
                    onClick={() => rotatePDF(180)}
                    disabled={loading}
                    className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    Rotate 180°
                  </button>
                  <button
                    onClick={() => rotatePDF(270)}
                    disabled={loading}
                    className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    Rotate 270°
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function OperationCard({ title, description, icon, onClick }: {
  title: string;
  description: string;
  icon: string;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition hover:transform hover:-translate-y-1"
    >
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}