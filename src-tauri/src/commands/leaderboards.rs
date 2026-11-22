use crate::models::{ReadersChoiceItem, TopSpenderItem};
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub fn get_readers_choice(state: State<'_, AppState>) -> Result<Vec<ReadersChoiceItem>, String> {
    let items = state.readers_choice.lock().map_err(|e| e.to_string())?;
    Ok(items.clone())
}

#[tauri::command]
pub fn get_top_spenders(state: State<'_, AppState>) -> Result<Vec<TopSpenderItem>, String> {
    let items = state.top_spenders.lock().map_err(|e| e.to_string())?;
    Ok(items.clone())
}
