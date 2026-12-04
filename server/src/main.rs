mod detect;
mod http;
mod router;
mod screens;
mod state;
mod tui;

include!(concat!(env!("OUT_DIR"), "/embedded_assets.rs"));

use detect::is_terminal_client;
use http::{read_request, Request, Response};
use router::{CurlRouter, ScreenResult};
use state::SharedState;
use std::env;
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{self, TrySendError};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

const WORKERS: usize = 64;
const QUEUE_CAP: usize = 256;

fn main() {
    #[cfg(unix)]
    install_signal_handlers();

    let port = env::var("PORT").unwrap_or_else(|_| "8080".to_string());
    let addr = format!("0.0.0.0:{port}");

    let listener = TcpListener::bind(&addr).unwrap_or_else(|e| {
        eprintln!("Failed to bind {addr}: {e}");
        std::process::exit(1);
    });

    let likes_file = resolve_likes_file();
    let state = Arc::new(SharedState::with_likes_file(likes_file.clone()));
    let curl_router = Arc::new(screens::build_router());
    let (tx, rx) = mpsc::sync_channel::<TcpStream>(QUEUE_CAP);
    let rx = Arc::new(Mutex::new(rx));

    for _ in 0..WORKERS {
        let rx = Arc::clone(&rx);
        let state = Arc::clone(&state);
        let curl_router = Arc::clone(&curl_router);
        thread::spawn(move || loop {
            let stream = match rx.lock().ok().and_then(|g| g.recv().ok()) {
                Some(s) => s,
                None => break,
            };
            handle_connection(stream, &state, &curl_router);
        });
    }

    match &likes_file {
        Some(path) => eprintln!(
            "ndi-server listening on http://{addr} ({} assets, {WORKERS} workers, likes={})",
            ASSETS.len(),
            path.display()
        ),
        None => eprintln!(
            "ndi-server listening on http://{addr} ({} assets, {WORKERS} workers, likes=ram)",
            ASSETS.len()
        ),
    }

    for stream in listener.incoming().flatten() {
        if let Err(TrySendError::Full(mut s)) = tx.try_send(stream) {
            let _ = Response::text(503, "Service Unavailable", "Serveur sature, reessayez.\n")
                .write_to(&mut s, false);
        }
    }
}

fn handle_connection(mut stream: TcpStream, state: &SharedState, curl_router: &CurlRouter) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(10)));

    let Ok(Some(req)) = read_request(&mut stream) else {
        return;
    };
    let head_only = req.method == "HEAD";

    // 0. Healthcheck probes (/health, /healthz) without polluting web/curl hit counters
    if (req.method == "GET" || head_only) && (req.path == "/health" || req.path == "/healthz") {
        let resp = Response::json(200, "OK", "{\"status\":\"ok\"}");
        let _ = resp.write_to(&mut stream, head_only);
        return;
    }

    // 1. Shared JSON API for Angular frontend (and external tools)
    if req.path.starts_with("/api/") || req.path == "/api" {
        let resp = handle_api(&req, state);
        let _ = resp.write_to(&mut stream, head_only);
        return;
    }

    // 2. Direct embedded Angular static assets (/main-*.js, /styles-*.css, /favicon.ico, ...)
    if (req.method == "GET" || head_only) && req.path != "/" && req.path != "/index.html" {
        if let Some(asset) = find_asset(&req.path) {
            let resp = asset_response(asset, false);
            let _ = resp.write_to(&mut stream, head_only);
            return;
        }
    }

    // 3. Terminal client discrimination (curl / non-HTML Accept / ?format=text)
    if is_terminal_client(&req) {
        state.record_curl_hit();
        match curl_router.dispatch(&req, state) {
            ScreenResult::Text(resp) => {
                let _ = resp.write_to(&mut stream, head_only);
            }
            ScreenResult::Stream(streamer) => {
                if head_only {
                    let resp = Response::text(200, "OK", "");
                    let _ = resp.write_to(&mut stream, true);
                } else {
                    let _ = streamer(&mut stream);
                }
            }
        }
        return;
    }

    // 4. Browser SPA fallback -> serve Angular index.html
    state.record_web_hit();
    if let Some(index) = find_asset("/index.html") {
        let resp = asset_response(index, true);
        let _ = resp.write_to(&mut stream, head_only);
    } else {
        let resp = Response::text(
            503,
            "Service Unavailable",
            "Frontend Angular non embarque. Lancez `ng build` ou construisez l'image Docker.\n",
        );
        let _ = resp.write_to(&mut stream, head_only);
    }
}

fn handle_api(req: &Request, state: &SharedState) -> Response {
    match (req.method.as_str(), req.path.as_str()) {
        ("GET" | "HEAD", "/api/health") => Response::json(200, "OK", "{\"status\":\"ok\"}"),
        ("GET" | "HEAD", "/api/state") => Response::json(200, "OK", state.to_json()),
        ("GET" | "HEAD", "/api/likes") => {
            Response::json(200, "OK", format!("{{\"likes\":{}}}", state.likes()))
        }
        ("POST", "/api/likes" | "/api/likes/increment") => Response::json(
            200,
            "OK",
            format!("{{\"likes\":{}}}", state.increment_likes()),
        ),
        ("POST", path) if path.starts_with("/api/quiz/") => {
            let id_str = path.trim_start_matches("/api/quiz/");
            let Ok(id) = id_str.parse::<u32>() else {
                return Response::json(400, "Bad Request", "{\"error\":\"invalid question id\"}");
            };
            let fields = req.form_fields();
            let choice = fields
                .get("reponse")
                .or_else(|| fields.get("answer"))
                .or_else(|| fields.get("choice"))
                .map(String::as_str)
                .unwrap_or("");
            match state.submit_answer(id, choice, "web") {
                Ok(_) => Response::json(200, "OK", state.to_json()),
                Err(msg) => Response::json(
                    400,
                    "Bad Request",
                    format!("{{\"error\":{}}}", http::json_escape(&msg)),
                ),
            }
        }
        _ => Response::json(404, "Not Found", "{\"error\":\"not found\"}"),
    }
}

fn find_asset(path: &str) -> Option<&'static EmbeddedAsset> {
    ASSETS.iter().find(|a| a.path == path)
}

fn asset_response(asset: &EmbeddedAsset, is_html_entry: bool) -> Response {
    let mut resp = Response::ok(asset.content_type, asset.bytes);
    if asset.gzipped {
        resp = resp.with_header("Content-Encoding", "gzip");
    }
    if is_html_entry {
        resp = resp
            .with_header("Vary", "User-Agent, Accept, Accept-Encoding")
            .with_header("Cache-Control", "no-cache");
    } else if asset.immutable {
        resp = resp
            .with_header("Vary", "Accept-Encoding")
            .with_header("Cache-Control", "public, max-age=31536000, immutable");
    } else {
        resp = resp
            .with_header("Vary", "Accept-Encoding")
            .with_header("Cache-Control", "public, max-age=3600");
    }
    resp
}

#[cfg(unix)]
fn install_signal_handlers() {
    const SIGINT: i32 = 2;
    const SIGTERM: i32 = 15;

    extern "C" fn handle_shutdown(_sig: i32) {
        // `_exit` is POSIX async-signal-safe and exits immediately even as PID 1.
        unsafe { _exit(0) };
    }

    unsafe extern "C" {
        fn signal(sig: i32, handler: extern "C" fn(i32)) -> usize;
        fn _exit(status: i32) -> !;
    }

    unsafe {
        signal(SIGINT, handle_shutdown);
        signal(SIGTERM, handle_shutdown);
    }
}

fn resolve_likes_file() -> Option<PathBuf> {
    if let Ok(val) = env::var("LIKES_FILE") {
        let trimmed = val.trim();
        if !trimmed.is_empty() {
            return Some(PathBuf::from(trimmed));
        }
    }
    let default_dir = Path::new("/data");
    if default_dir.is_dir() {
        return Some(default_dir.join("likes.txt"));
    }
    None
}


