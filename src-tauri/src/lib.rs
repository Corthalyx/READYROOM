use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeMetadata {
    pub app_name: String,
    pub app_version: String,
    pub os: &'static str,
    pub arch: &'static str,
    pub is_mobile: bool,
    pub is_desktop: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaBoundaryStatus {
    pub native_player_bridge: bool,
    pub webview_playback_mode: &'static str,
    pub drm_cdm_bundled: bool,
    pub drm_notice: &'static str,
}

#[tauri::command]
fn get_runtime_info() -> RuntimeMetadata {
    RuntimeMetadata {
        app_name: env!("CARGO_PKG_NAME").to_string(),
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
        is_mobile: cfg!(any(target_os = "android", target_os = "ios")),
        is_desktop: cfg!(any(
            target_os = "windows",
            target_os = "macos",
            target_os = "linux"
        )),
    }
}

#[tauri::command]
fn get_media_boundary_info() -> MediaBoundaryStatus {
    let webview_mode = if cfg!(target_os = "windows") {
        "webview2-edge-chromium"
    } else if cfg!(target_os = "macos") {
        "wkwebview-webkit"
    } else if cfg!(target_os = "linux") {
        "webkitgtk-gstreamer"
    } else if cfg!(target_os = "android") {
        "android-system-webview"
    } else {
        "unknown-webview"
    };

    MediaBoundaryStatus {
        native_player_bridge: false,
        webview_playback_mode: webview_mode,
        drm_cdm_bundled: false,
        drm_notice: "No licensed hardware/software DRM CDM (Widevine, FairPlay, or PlayReady) is bundled or claimed by this shell.",
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_runtime_info,
            get_media_boundary_info
        ])
        .run(tauri::generate_context!())
        .expect("error while running READYROOM Tauri application");
}
