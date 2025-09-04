#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod pdf_commands;

use pdf_commands::*;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            rotate_pdf,
            extract_pages,
            merge_pdfs,
            split_pdf,
            reorder_pages,
            get_pdf_metadata
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}