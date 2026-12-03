use std::env;
use std::fs;
use std::path::{Path, PathBuf};

fn main() {
    println!("cargo:rerun-if-env-changed=ASSETS_DIR");

    let assets_dir = env::var("ASSETS_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("../ndi2026/dist/ndi2026/browser"));

    let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR not set"));
    let dest_path = out_dir.join("embedded_assets.rs");

    let mut entries = Vec::new();
    if assets_dir.is_dir() {
        println!("cargo:rerun-if-changed={}", assets_dir.display());
        collect_files(&assets_dir, &assets_dir, &mut entries);
        entries.sort_by(|a, b| a.0.cmp(&b.0));
    }

    let mut code = String::from(
        "pub struct EmbeddedAsset {\n\
         \x20   pub path: &'static str,\n\
         \x20   pub content_type: &'static str,\n\
         \x20   pub gzipped: bool,\n\
         \x20   pub immutable: bool,\n\
         \x20   pub bytes: &'static [u8],\n\
         }\n\n\
         pub static ASSETS: &[EmbeddedAsset] = &[\n",
    );

    for (rel_path, abs_path) in entries {
        println!("cargo:rerun-if-changed={}", abs_path.display());

        let (route_path, gzipped) = if let Some(stripped) = rel_path.strip_suffix(".gz") {
            (format!("/{stripped}"), true)
        } else {
            (format!("/{rel_path}"), false)
        };

        let content_type = guess_content_type(&route_path);
        let immutable = is_hashed_asset(&route_path);
        let abs_str = abs_path
            .canonicalize()
            .unwrap_or(abs_path)
            .to_string_lossy()
            .replace('\\', "/");

        code.push_str(&format!(
            "    EmbeddedAsset {{\n\
             \x20       path: {route_path:?},\n\
             \x20       content_type: {content_type:?},\n\
             \x20       gzipped: {gzipped},\n\
             \x20       immutable: {immutable},\n\
             \x20       bytes: include_bytes!({abs_str:?}),\n\
             \x20   }},\n"
        ));
    }

    code.push_str("];\n");
    fs::write(&dest_path, code).expect("failed to write embedded_assets.rs");
}

fn collect_files(root: &Path, dir: &Path, out: &mut Vec<(String, PathBuf)>) {
    let Ok(read_dir) = fs::read_dir(dir) else {
        return;
    };
    for entry in read_dir.flatten() {
        let path = entry.path();
        if path.is_dir() {
            collect_files(root, &path, out);
        } else if path.is_file() {
            let Ok(rel) = path.strip_prefix(root) else {
                continue;
            };
            let rel_str = rel.to_string_lossy().replace('\\', "/");
            out.push((rel_str, path));
        }
    }
}

fn guess_content_type(path: &str) -> &'static str {
    let ext = path.rsplit('.').next().unwrap_or("");
    match ext {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "glb" => "model/gltf-binary",
        "gltf" => "model/gltf+json",
        "txt" => "text/plain; charset=utf-8",
        "xml" => "application/xml; charset=utf-8",
        _ => "application/octet-stream",
    }
}

fn is_hashed_asset(path: &str) -> bool {
    (path.ends_with(".js") || path.ends_with(".css")) && path.contains('-')
}
