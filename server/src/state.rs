use crate::http::json_escape;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;

const APP_NAME: &str = "Musée des Réussites de l’Humanité";
const TAGLINE: &str = "Exposition permanente 2006 → 2046 | Archives An-Toine";

pub struct SharedState {
    curl_hits: AtomicU64,
    web_hits: AtomicU64,
    likes: AtomicU64,
    likes_file: Option<PathBuf>,
    likes_io_lock: Mutex<()>,
}

impl SharedState {
    #[allow(dead_code)]
    pub fn new() -> Self {
        Self::with_likes_file(None)
    }

    pub fn with_likes_file(likes_file: Option<PathBuf>) -> Self {
        let initial_likes = likes_file
            .as_deref()
            .and_then(load_likes_file)
            .unwrap_or(0);
        Self {
            curl_hits: AtomicU64::new(0),
            web_hits: AtomicU64::new(0),
            likes: AtomicU64::new(initial_likes),
            likes_file,
            likes_io_lock: Mutex::new(()),
        }
    }

    pub fn record_curl_hit(&self) {
        self.curl_hits.fetch_add(1, Ordering::Relaxed);
    }

    pub fn record_web_hit(&self) {
        self.web_hits.fetch_add(1, Ordering::Relaxed);
    }

    pub fn likes(&self) -> u64 {
        self.likes.load(Ordering::Relaxed)
    }

    pub fn increment_likes(&self) -> u64 {
        let next = self.likes.fetch_add(1, Ordering::Relaxed) + 1;
        if let Some(path) = &self.likes_file {
            if let Ok(_guard) = self.likes_io_lock.lock() {
                let latest = self.likes.load(Ordering::Relaxed);
                persist_likes_file(path, latest);
            }
        }
        next
    }

    pub fn snapshot(&self) -> AppStateSnapshot {
        AppStateSnapshot {
            app_name: APP_NAME,
            tagline: TAGLINE,
            curl_hits: self.curl_hits.load(Ordering::Relaxed),
            web_hits: self.web_hits.load(Ordering::Relaxed),
            likes: self.likes.load(Ordering::Relaxed),
        }
    }

    pub fn to_json(&self) -> String {
        let snap = self.snapshot();
        format!(
            "{{\"appName\":{},\"tagline\":{},\"curlHits\":{},\"webHits\":{},\"likes\":{}}}",
            json_escape(snap.app_name),
            json_escape(snap.tagline),
            snap.curl_hits,
            snap.web_hits,
            snap.likes
        )
    }
}

#[derive(Debug, Clone)]
pub struct AppStateSnapshot {
    pub app_name: &'static str,
    pub tagline: &'static str,
    pub curl_hits: u64,
    pub web_hits: u64,
    pub likes: u64,
}

fn load_likes_file(path: &Path) -> Option<u64> {
    let raw = fs::read_to_string(path).ok()?;
    raw.trim().parse::<u64>().ok()
}

fn persist_likes_file(path: &Path, value: u64) {
    if let Some(parent) = path.parent().filter(|p| !p.as_os_str().is_empty()) {
        let _ = fs::create_dir_all(parent);
    }
    let payload = format!("{value}\n");
    let mut tmp = path.as_os_str().to_os_string();
    tmp.push(".tmp");
    let tmp_path = PathBuf::from(tmp);

    let res = fs::write(&tmp_path, &payload)
        .and_then(|_| fs::rename(&tmp_path, path))
        .or_else(|_| {
            let _ = fs::remove_file(&tmp_path);
            fs::write(path, &payload)
        });

    if let Err(err) = res {
        eprintln!("Warning: unable to persist likes to {}: {err}", path.display());
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    #[test]
    fn persists_likes_across_restarts() {
        let path = env::temp_dir().join(format!("ndi-likes-test-{}.txt", std::process::id()));
        let _ = fs::remove_file(&path);

        let state1 = SharedState::with_likes_file(Some(path.clone()));
        assert_eq!(state1.likes(), 0);
        assert_eq!(state1.increment_likes(), 1);
        assert_eq!(state1.increment_likes(), 2);

        let state2 = SharedState::with_likes_file(Some(path.clone()));
        assert_eq!(state2.likes(), 2);
        assert_eq!(state2.increment_likes(), 3);

        let _ = fs::remove_file(&path);
    }
}
