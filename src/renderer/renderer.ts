let currentFile: string | null = null;
let currentMetadata: any = null;

const dropZone = document.getElementById('dropZone')!;
const browseBtn = document.getElementById('browseBtn')!;
const operationsGrid = document.getElementById('operationsGrid')!;
const fileInfo = document.getElementById('fileInfo')!;
const fileName = document.getElementById('fileName')!;
const filePages = document.getElementById('filePages')!;
const clearBtn = document.getElementById('clearBtn')!;
const modal = document.getElementById('operationModal')!;
const modalBody = document.getElementById('modalBody')!;
const closeModal = document.querySelector('.close')!;
const loading = document.getElementById('loading')!;
const toast = document.getElementById('toast')!;

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', async (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  
  const files = Array.from(e.dataTransfer!.files);
  const pdfFile = files.find(f => f.path.toLowerCase().endsWith('.pdf'));
  
  if (pdfFile) {
    await loadPDF(pdfFile.path);
  } else {
    showToast('Please drop a PDF file', 'error');
  }
});

browseBtn.addEventListener('click', async () => {
  const filePath = await window.electronAPI.openFile();
  if (filePath) {
    await loadPDF(filePath);
  }
});

clearBtn.addEventListener('click', () => {
  currentFile = null;
  currentMetadata = null;
  dropZone.style.display = 'block';
  operationsGrid.style.display = 'none';
  fileInfo.style.display = 'none';
});

async function loadPDF(filePath: string) {
  try {
    showLoading();
    currentFile = filePath;
    currentMetadata = await window.electronAPI.pdf.getMetadata(filePath);
    
    fileName.textContent = `File: ${filePath.split(/[\\/]/).pop()}`;
    filePages.textContent = `Pages: ${currentMetadata.pageCount} | Size: ${formatFileSize(currentMetadata.fileSize)}`;
    
    dropZone.style.display = 'none';
    operationsGrid.style.display = 'grid';
    fileInfo.style.display = 'block';
    hideLoading();
  } catch (error) {
    hideLoading();
    showToast(`Failed to load PDF: ${error instanceof Error ? error.message : String(error)}`, 'error');
  }
}

function formatFileSize(bytes: number): string {
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  if (bytes === 0) return '0 Bytes';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}

document.querySelectorAll('.operation-card').forEach(card => {
  card.addEventListener('click', () => {
    const operation = card.getAttribute('data-operation');
    showOperationModal(operation!);
  });
});

function showOperationModal(operation: string) {
  const modalContent = getModalContent(operation);
  modalBody.innerHTML = modalContent;
  modal.style.display = 'flex';
  
  setTimeout(() => {
    setupModalHandlers(operation);
  }, 0);
}

function getModalContent(operation: string): string {
  switch (operation) {
    case 'rotate':
      return `
        <h2>Rotate Pages</h2>
        <form id="rotateForm">
          <div class="form-group">
            <label>Rotation Angle</label>
            <select name="degrees" required>
              <option value="90">90° Clockwise</option>
              <option value="180">180°</option>
              <option value="270">270° Clockwise</option>
            </select>
          </div>
          <div class="form-group">
            <label>Pages to Rotate</label>
            <select name="pageSelection">
              <option value="all">All Pages</option>
              <option value="specific">Specific Pages</option>
            </select>
          </div>
          <div class="form-group" id="specificPagesGroup" style="display: none;">
            <label>Select Pages (1-${currentMetadata?.pageCount})</label>
            <div class="page-grid" id="pageGrid"></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModalDialog()">Cancel</button>
            <button type="submit" class="btn btn-primary">Rotate</button>
          </div>
        </form>
      `;
      
    case 'extract':
      return `
        <h2>Extract Pages</h2>
        <form id="extractForm">
          <div class="form-group">
            <label>Select Pages to Extract (1-${currentMetadata?.pageCount})</label>
            <div class="page-grid" id="pageGrid"></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModalDialog()">Cancel</button>
            <button type="submit" class="btn btn-primary">Extract</button>
          </div>
        </form>
      `;
      
    case 'merge':
      return `
        <h2>Merge PDFs</h2>
        <form id="mergeForm">
          <div class="form-group">
            <label>Select PDF Files to Merge</label>
            <button type="button" class="btn btn-primary" id="selectFilesBtn">Select Files</button>
            <div id="selectedFilesList" style="margin-top: 1rem;"></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModalDialog()">Cancel</button>
            <button type="submit" class="btn btn-primary">Merge</button>
          </div>
        </form>
      `;
      
    case 'split':
      return `
        <h2>Split PDF</h2>
        <form id="splitForm">
          <div class="form-group">
            <label>Split Mode</label>
            <select name="mode" id="splitMode">
              <option value="individual">Individual Pages</option>
              <option value="pages">Every N Pages</option>
              <option value="specific">At Specific Pages</option>
            </select>
          </div>
          <div class="form-group" id="pagesPerFile" style="display: none;">
            <label>Pages Per File</label>
            <input type="number" name="pagesCount" min="1" max="${currentMetadata?.pageCount}">
          </div>
          <div class="form-group" id="splitPoints" style="display: none;">
            <label>Split After Pages (comma-separated)</label>
            <input type="text" name="splitPages" placeholder="e.g., 5, 10, 15">
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModalDialog()">Cancel</button>
            <button type="submit" class="btn btn-primary">Split</button>
          </div>
        </form>
      `;
      
    case 'reorder':
      return `
        <h2>Reorder Pages</h2>
        <form id="reorderForm">
          <div class="form-group">
            <label>Drag to Reorder Pages</label>
            <div id="sortablePages" style="display: flex; flex-wrap: wrap; gap: 0.5rem;"></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModalDialog()">Cancel</button>
            <button type="submit" class="btn btn-primary">Reorder</button>
          </div>
        </form>
      `;
      
    default:
      return '';
  }
}

function setupModalHandlers(operation: string) {
  switch (operation) {
    case 'rotate':
      setupRotateHandlers();
      break;
    case 'extract':
      setupExtractHandlers();
      break;
    case 'merge':
      setupMergeHandlers();
      break;
    case 'split':
      setupSplitHandlers();
      break;
    case 'reorder':
      setupReorderHandlers();
      break;
  }
}

function setupRotateHandlers() {
  const form = document.getElementById('rotateForm') as HTMLFormElement;
  const pageSelection = form.querySelector('[name="pageSelection"]') as HTMLSelectElement;
  const specificPagesGroup = document.getElementById('specificPagesGroup')!;
  const pageGrid = document.getElementById('pageGrid')!;
  
  pageSelection.addEventListener('change', () => {
    if (pageSelection.value === 'specific') {
      specificPagesGroup.style.display = 'block';
      renderPageGrid(pageGrid);
    } else {
      specificPagesGroup.style.display = 'none';
    }
  });
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const degrees = parseInt(formData.get('degrees') as string) as any;
    
    let pages: number[] | 'all' = 'all';
    if (pageSelection.value === 'specific') {
      pages = getSelectedPages(pageGrid);
      if (pages.length === 0) {
        showToast('Please select at least one page', 'error');
        return;
      }
    }
    
    const outputPath = await window.electronAPI.saveFile(`${currentFile!.replace('.pdf', '')}_rotated.pdf`);
    if (!outputPath) return;
    
    try {
      showLoading();
      const result = await window.electronAPI.pdf.rotate(currentFile!, outputPath, { degrees, pages });
      hideLoading();
      
      if (result.success) {
        showToast(result.message || 'PDF rotated successfully', 'success');
        closeModalDialog();
      } else {
        showToast(result.error || 'Failed to rotate PDF', 'error');
      }
    } catch (error) {
      hideLoading();
      showToast('An error occurred', 'error');
    }
  });
}

function setupExtractHandlers() {
  const form = document.getElementById('extractForm') as HTMLFormElement;
  const pageGrid = document.getElementById('pageGrid')!;
  
  renderPageGrid(pageGrid);
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selectedPages = getSelectedPages(pageGrid);
    
    if (selectedPages.length === 0) {
      showToast('Please select at least one page', 'error');
      return;
    }
    
    const outputPath = await window.electronAPI.saveFile(`${currentFile!.replace('.pdf', '')}_extracted.pdf`);
    if (!outputPath) return;
    
    try {
      showLoading();
      const result = await window.electronAPI.pdf.extract(currentFile!, {
        pages: selectedPages,
        outputPath
      });
      hideLoading();
      
      if (result.success) {
        showToast(result.message || 'Pages extracted successfully', 'success');
        closeModalDialog();
      } else {
        showToast(result.error || 'Failed to extract pages', 'error');
      }
    } catch (error) {
      hideLoading();
      showToast('An error occurred', 'error');
    }
  });
}

let selectedMergeFiles: string[] = [];

function setupMergeHandlers() {
  const form = document.getElementById('mergeForm') as HTMLFormElement;
  const selectFilesBtn = document.getElementById('selectFilesBtn')!;
  const selectedFilesList = document.getElementById('selectedFilesList')!;
  
  selectFilesBtn.addEventListener('click', async () => {
    const files = await window.electronAPI.openFiles();
    selectedMergeFiles = files;
    
    selectedFilesList.innerHTML = files.length > 0 
      ? `<ul>${files.map((f: string) => `<li>${f.split(/[\\/]/).pop()}</li>`).join('')}</ul>`
      : '<p>No files selected</p>';
  });
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (selectedMergeFiles.length < 2) {
      showToast('Please select at least 2 PDF files', 'error');
      return;
    }
    
    const outputPath = await window.electronAPI.saveFile('merged.pdf');
    if (!outputPath) return;
    
    try {
      showLoading();
      const result = await window.electronAPI.pdf.merge({
        inputPaths: selectedMergeFiles,
        outputPath
      });
      hideLoading();
      
      if (result.success) {
        showToast(result.message || 'PDFs merged successfully', 'success');
        closeModalDialog();
      } else {
        showToast(result.error || 'Failed to merge PDFs', 'error');
      }
    } catch (error) {
      hideLoading();
      showToast('An error occurred', 'error');
    }
  });
}

function setupSplitHandlers() {
  const form = document.getElementById('splitForm') as HTMLFormElement;
  const splitMode = document.getElementById('splitMode') as HTMLSelectElement;
  const pagesPerFile = document.getElementById('pagesPerFile')!;
  const splitPoints = document.getElementById('splitPoints')!;
  
  splitMode.addEventListener('change', () => {
    pagesPerFile.style.display = splitMode.value === 'pages' ? 'block' : 'none';
    splitPoints.style.display = splitMode.value === 'specific' ? 'block' : 'none';
  });
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    
    const outputDirectory = await window.electronAPI.selectDirectory();
    if (!outputDirectory) return;
    
    let value: number | number[] | undefined;
    
    if (splitMode.value === 'pages') {
      value = parseInt(formData.get('pagesCount') as string);
    } else if (splitMode.value === 'specific') {
      const splitPages = (formData.get('splitPages') as string)
        .split(',')
        .map(p => parseInt(p.trim()))
        .filter(p => !isNaN(p));
      value = splitPages;
    }
    
    try {
      showLoading();
      const result = await window.electronAPI.pdf.split({
        inputPath: currentFile!,
        outputDirectory,
        mode: splitMode.value as any,
        value
      });
      hideLoading();
      
      if (result.success) {
        showToast(result.message || 'PDF split successfully', 'success');
        closeModalDialog();
      } else {
        showToast(result.error || 'Failed to split PDF', 'error');
      }
    } catch (error) {
      hideLoading();
      showToast('An error occurred', 'error');
    }
  });
}

function setupReorderHandlers() {
  const form = document.getElementById('reorderForm') as HTMLFormElement;
  const sortablePages = document.getElementById('sortablePages')!;
  
  for (let i = 1; i <= currentMetadata.pageCount; i++) {
    const pageDiv = document.createElement('div');
    pageDiv.className = 'page-item';
    pageDiv.textContent = `Page ${i}`;
    pageDiv.draggable = true;
    pageDiv.dataset.page = i.toString();
    
    pageDiv.addEventListener('dragstart', (e) => {
      (e as any).dataTransfer.effectAllowed = 'move';
      (e as any).dataTransfer.setData('text/html', pageDiv.innerHTML);
      pageDiv.classList.add('dragging');
    });
    
    pageDiv.addEventListener('dragend', () => {
      pageDiv.classList.remove('dragging');
    });
    
    pageDiv.addEventListener('dragover', (e) => {
      e.preventDefault();
      const draggingElement = document.querySelector('.dragging');
      if (draggingElement && draggingElement !== pageDiv) {
        const rect = pageDiv.getBoundingClientRect();
        const midpoint = rect.x + rect.width / 2;
        if ((e as any).clientX < midpoint) {
          sortablePages.insertBefore(draggingElement, pageDiv);
        } else {
          sortablePages.insertBefore(draggingElement, pageDiv.nextSibling);
        }
      }
    });
    
    sortablePages.appendChild(pageDiv);
  }
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const pageOrder = Array.from(sortablePages.children).map(child => 
      parseInt((child as HTMLElement).dataset.page!)
    );
    
    const outputPath = await window.electronAPI.saveFile(`${currentFile!.replace('.pdf', '')}_reordered.pdf`);
    if (!outputPath) return;
    
    try {
      showLoading();
      const result = await window.electronAPI.pdf.reorder({
        inputPath: currentFile!,
        pageOrder,
        outputPath
      });
      hideLoading();
      
      if (result.success) {
        showToast(result.message || 'Pages reordered successfully', 'success');
        closeModalDialog();
      } else {
        showToast(result.error || 'Failed to reorder pages', 'error');
      }
    } catch (error) {
      hideLoading();
      showToast('An error occurred', 'error');
    }
  });
}

function renderPageGrid(container: HTMLElement) {
  container.innerHTML = '';
  for (let i = 1; i <= currentMetadata.pageCount; i++) {
    const pageDiv = document.createElement('div');
    pageDiv.className = 'page-item';
    pageDiv.textContent = i.toString();
    pageDiv.dataset.page = i.toString();
    
    pageDiv.addEventListener('click', () => {
      pageDiv.classList.toggle('selected');
    });
    
    container.appendChild(pageDiv);
  }
}

function getSelectedPages(container: HTMLElement): number[] {
  return Array.from(container.querySelectorAll('.page-item.selected'))
    .map(el => parseInt((el as HTMLElement).dataset.page!));
}

closeModal.addEventListener('click', closeModalDialog);
window.addEventListener('click', (e) => {
  if (e.target === modal) {
    closeModalDialog();
  }
});

function closeModalDialog() {
  modal.style.display = 'none';
  modalBody.innerHTML = '';
  selectedMergeFiles = [];
}

(window as any).closeModalDialog = closeModalDialog;

function showLoading() {
  loading.style.display = 'block';
}

function hideLoading() {
  loading.style.display = 'none';
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.style.display = 'block';
  
  setTimeout(() => {
    toast.style.display = 'none';
  }, 3000);
}