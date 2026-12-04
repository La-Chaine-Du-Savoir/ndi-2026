use crate::http::Request;

const CLI_AGENTS: &[&str] = &[
    "curl",
    "wget",
    "httpie",
    "powershell",
    "libcurl",
    "fetch/",
    "lynx",
    "w3m",
];

/// Returns true if the request comes from `curl` or another CLI/non-HTML client.
/// Combines `User-Agent`, `Accept` (missing `text/html`), and optional debug query params.
pub fn is_terminal_client(req: &Request) -> bool {
    if let Some(fmt) = req.query_param("format") {
        if fmt.eq_ignore_ascii_case("text") || fmt.eq_ignore_ascii_case("cli") {
            return true;
        }
        if fmt.eq_ignore_ascii_case("html") {
            return false;
        }
    }
    if req.query_param("curl") == Some("1") {
        return true;
    }

    if let Some(ua) = req.header("user-agent") {
        let lower = ua.to_ascii_lowercase();
        if CLI_AGENTS.iter().any(|agent| lower.contains(agent)) {
            return true;
        }
    }

    match req.header("accept") {
        None | Some("") => true,
        Some(accept) => {
            let lower = accept.to_ascii_lowercase();
            !lower.contains("text/html") && !lower.contains("application/xhtml+xml")
        }
    }
}

/// ANSI colors are enabled by default for terminal clients, unless `?ansi=0` is set.
pub fn ansi_enabled(req: &Request) -> bool {
    req.query_param("ansi") != Some("0") && req.query_param("no-color") != Some("1")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn make_req(ua: Option<&str>, accept: Option<&str>, query: &[(&str, &str)]) -> Request {
        let mut headers = HashMap::new();
        if let Some(v) = ua {
            headers.insert("user-agent".into(), v.into());
        }
        if let Some(v) = accept {
            headers.insert("accept".into(), v.into());
        }
        let query = query
            .iter()
            .map(|(k, v)| ((*k).to_string(), (*v).to_string()))
            .collect();
        Request {
            method: "GET".into(),
            path: "/".into(),
            query,
            headers,
            body: Vec::new(),
        }
    }

    #[test]
    fn detects_curl_and_browser() {
        let curl = make_req(Some("curl/8.7.1"), Some("*/*"), &[]);
        assert!(is_terminal_client(&curl));

        let browser = make_req(
            Some("Mozilla/5.0 (X11; Linux x86_64)"),
            Some("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"),
            &[],
        );
        assert!(!is_terminal_client(&browser));

        let browser_override = make_req(
            Some("Mozilla/5.0"),
            Some("text/html"),
            &[("format", "text")],
        );
        assert!(is_terminal_client(&browser_override));
    }
}
