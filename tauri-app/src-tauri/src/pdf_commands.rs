use lopdf::{Document, Object, Dictionary};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Serialize, Deserialize)]
pub struct PDFMetadata {
    page_count: usize,
    file_size: u64,
    title: Option<String>,
    author: Option<String>,
    subject: Option<String>,
    creator: Option<String>,
}

#[derive(Serialize, Deserialize)]
pub struct OperationResult {
    success: bool,
    message: Option<String>,
    error: Option<String>,
    file_path: Option<String>,
}

#[derive(Serialize, Deserialize)]
pub struct RotationOptions {
    degrees: u16,
    pages: Option<Vec<usize>>,
}

#[tauri::command]
pub fn get_pdf_metadata(file_path: String) -> Result<PDFMetadata, String> {
    let doc = Document::load(&file_path).map_err(|e| format!("Failed to load PDF: {}", e))?;
    let file_metadata = fs::metadata(&file_path).map_err(|e| format!("Failed to get file metadata: {}", e))?;
    
    let info = doc.trailer.get(b"Info")
        .and_then(|obj| doc.get_object(obj.as_reference().ok()?).ok())
        .and_then(|obj| obj.as_dict().ok())
        .cloned()
        .unwrap_or_default();
    
    Ok(PDFMetadata {
        page_count: doc.get_pages().len(),
        file_size: file_metadata.len(),
        title: get_pdf_string(&info, b"Title"),
        author: get_pdf_string(&info, b"Author"),
        subject: get_pdf_string(&info, b"Subject"),
        creator: get_pdf_string(&info, b"Creator"),
    })
}

#[tauri::command]
pub fn rotate_pdf(file_path: String, output_path: String, options: RotationOptions) -> OperationResult {
    match rotate_pdf_impl(&file_path, &output_path, options) {
        Ok(_) => OperationResult {
            success: true,
            message: Some("PDF rotated successfully".to_string()),
            error: None,
            file_path: Some(output_path),
        },
        Err(e) => OperationResult {
            success: false,
            message: None,
            error: Some(format!("Failed to rotate PDF: {}", e)),
            file_path: None,
        },
    }
}

#[tauri::command]
pub fn extract_pages(file_path: String, output_path: String, pages: Vec<usize>) -> OperationResult {
    match extract_pages_impl(&file_path, &output_path, pages) {
        Ok(_) => OperationResult {
            success: true,
            message: Some("Pages extracted successfully".to_string()),
            error: None,
            file_path: Some(output_path),
        },
        Err(e) => OperationResult {
            success: false,
            message: None,
            error: Some(format!("Failed to extract pages: {}", e)),
            file_path: None,
        },
    }
}

#[tauri::command]
pub fn merge_pdfs(input_paths: Vec<String>, output_path: String) -> OperationResult {
    match merge_pdfs_impl(input_paths, &output_path) {
        Ok(_) => OperationResult {
            success: true,
            message: Some("PDFs merged successfully".to_string()),
            error: None,
            file_path: Some(output_path),
        },
        Err(e) => OperationResult {
            success: false,
            message: None,
            error: Some(format!("Failed to merge PDFs: {}", e)),
            file_path: None,
        },
    }
}

#[tauri::command]
pub fn split_pdf(file_path: String, output_dir: String, mode: String, value: Option<usize>) -> OperationResult {
    match split_pdf_impl(&file_path, &output_dir, &mode, value) {
        Ok(count) => OperationResult {
            success: true,
            message: Some(format!("PDF split into {} files", count)),
            error: None,
            file_path: Some(output_dir),
        },
        Err(e) => OperationResult {
            success: false,
            message: None,
            error: Some(format!("Failed to split PDF: {}", e)),
            file_path: None,
        },
    }
}

#[tauri::command]
pub fn reorder_pages(file_path: String, output_path: String, page_order: Vec<usize>) -> OperationResult {
    match reorder_pages_impl(&file_path, &output_path, page_order) {
        Ok(_) => OperationResult {
            success: true,
            message: Some("Pages reordered successfully".to_string()),
            error: None,
            file_path: Some(output_path),
        },
        Err(e) => OperationResult {
            success: false,
            message: None,
            error: Some(format!("Failed to reorder pages: {}", e)),
            file_path: None,
        },
    }
}

// Implementation functions

fn rotate_pdf_impl(file_path: &str, output_path: &str, options: RotationOptions) -> Result<(), Box<dyn std::error::Error>> {
    let mut doc = Document::load(file_path)?;
    let pages = doc.get_pages();
    
    let pages_to_rotate: Vec<usize> = if let Some(specific_pages) = options.pages {
        specific_pages.iter().map(|&p| p - 1).collect()
    } else {
        (0..pages.len()).collect()
    };
    
    for &page_num in &pages_to_rotate {
        if let Some(&page_id) = pages.get(page_num) {
            if let Ok(page_obj) = doc.get_object_mut(page_id) {
                if let Object::Dictionary(ref mut dict) = page_obj {
                    let current_rotation = dict.get(b"Rotate")
                        .and_then(|r| r.as_i64().ok())
                        .unwrap_or(0) as i64;
                    
                    let new_rotation = (current_rotation + options.degrees as i64) % 360;
                    dict.set("Rotate", new_rotation);
                }
            }
        }
    }
    
    doc.save(output_path)?;
    Ok(())
}

fn extract_pages_impl(file_path: &str, output_path: &str, pages: Vec<usize>) -> Result<(), Box<dyn std::error::Error>> {
    let doc = Document::load(file_path)?;
    let mut new_doc = Document::with_version("1.5");
    
    let all_pages = doc.get_pages();
    for &page_num in &pages {
        if page_num > 0 && page_num <= all_pages.len() {
            if let Some(&page_id) = all_pages.get(page_num - 1) {
                new_doc.add_object(doc.get_object(page_id)?.clone());
            }
        }
    }
    
    new_doc.save(output_path)?;
    Ok(())
}

fn merge_pdfs_impl(input_paths: Vec<String>, output_path: &str) -> Result<(), Box<dyn std::error::Error>> {
    let mut documents = vec![];
    
    for path in input_paths {
        documents.push(Document::load(&path)?);
    }
    
    if documents.is_empty() {
        return Err("No documents to merge".into());
    }
    
    let mut merged = documents.remove(0);
    
    for doc in documents {
        merged.merge(doc)?;
    }
    
    merged.save(output_path)?;
    Ok(())
}

fn split_pdf_impl(file_path: &str, output_dir: &str, mode: &str, value: Option<usize>) -> Result<usize, Box<dyn std::error::Error>> {
    let doc = Document::load(file_path)?;
    let page_count = doc.get_pages().len();
    let base_name = Path::new(file_path)
        .file_stem()
        .unwrap_or_default()
        .to_string_lossy();
    
    fs::create_dir_all(output_dir)?;
    let mut file_count = 0;
    
    match mode {
        "individual" => {
            for i in 0..page_count {
                let mut new_doc = Document::with_version("1.5");
                let pages = doc.get_pages();
                if let Some(&page_id) = pages.get(i) {
                    new_doc.add_object(doc.get_object(page_id)?.clone());
                }
                
                let output_path = format!("{}/{}_page_{}.pdf", output_dir, base_name, i + 1);
                new_doc.save(output_path)?;
                file_count += 1;
            }
        },
        "pages" => {
            let pages_per_file = value.unwrap_or(1);
            for chunk_start in (0..page_count).step_by(pages_per_file) {
                let mut new_doc = Document::with_version("1.5");
                let chunk_end = (chunk_start + pages_per_file).min(page_count);
                
                let pages = doc.get_pages();
                for i in chunk_start..chunk_end {
                    if let Some(&page_id) = pages.get(i) {
                        new_doc.add_object(doc.get_object(page_id)?.clone());
                    }
                }
                
                let output_path = format!("{}/{}_part_{}.pdf", output_dir, base_name, file_count + 1);
                new_doc.save(output_path)?;
                file_count += 1;
            }
        },
        _ => return Err("Invalid split mode".into()),
    }
    
    Ok(file_count)
}

fn reorder_pages_impl(file_path: &str, output_path: &str, page_order: Vec<usize>) -> Result<(), Box<dyn std::error::Error>> {
    let doc = Document::load(file_path)?;
    let mut new_doc = Document::with_version("1.5");
    
    let all_pages = doc.get_pages();
    for &page_num in &page_order {
        if page_num > 0 && page_num <= all_pages.len() {
            if let Some(&page_id) = all_pages.get(page_num - 1) {
                new_doc.add_object(doc.get_object(page_id)?.clone());
            }
        }
    }
    
    new_doc.save(output_path)?;
    Ok(())
}

fn get_pdf_string(dict: &Dictionary, key: &[u8]) -> Option<String> {
    dict.get(key)
        .and_then(|obj| match obj {
            Object::String(s, _) => Some(String::from_utf8_lossy(s).to_string()),
            _ => None,
        })
}