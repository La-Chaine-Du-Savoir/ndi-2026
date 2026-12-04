use crate::detect::ansi_enabled;
use crate::http::{Request, Response};
use crate::state::SharedState;
use crate::tui::{AlertKind, Tui};
use std::collections::HashMap;
use std::io;
use std::net::TcpStream;

pub struct RouteContext<'a> {
    pub req: &'a Request,
    pub params: HashMap<String, String>,
    pub state: &'a SharedState,
    pub base_url: String,
    pub ansi: bool,
    pub routes: &'a [RouteDescriptor],
}

#[derive(Clone)]
pub struct RouteDescriptor {
    pub method: &'static str,
    pub pattern: &'static str,
    pub example_cmd: &'static str,
    pub summary: &'static str,
}

pub enum ScreenResult {
    Text(Response),
    Stream(Box<dyn FnOnce(&mut TcpStream) -> io::Result<()>>),
}

type RouteHandler = fn(&RouteContext<'_>) -> ScreenResult;

struct RegisteredRoute {
    descriptor: RouteDescriptor,
    handler: RouteHandler,
}

pub struct CurlRouter {
    routes: Vec<RegisteredRoute>,
    descriptors: Vec<RouteDescriptor>,
}

impl CurlRouter {
    pub fn new() -> Self {
        Self {
            routes: Vec::new(),
            descriptors: Vec::new(),
        }
    }

    pub fn add(
        &mut self,
        method: &'static str,
        pattern: &'static str,
        example_cmd: &'static str,
        summary: &'static str,
        handler: RouteHandler,
    ) -> &mut Self {
        let descriptor = RouteDescriptor {
            method,
            pattern,
            example_cmd,
            summary,
        };
        self.descriptors.push(descriptor.clone());
        self.routes.push(RegisteredRoute { descriptor, handler });
        self
    }

    pub fn dispatch(&self, req: &Request, state: &SharedState) -> ScreenResult {
        let method = if req.method == "HEAD" {
            "GET"
        } else {
            req.method.as_str()
        };

        for route in &self.routes {
            if route.descriptor.method == method {
                if let Some(params) = match_pattern(route.descriptor.pattern, &req.path) {
                    let ctx = RouteContext {
                        req,
                        params,
                        state,
                        base_url: req.base_url(),
                        ansi: ansi_enabled(req),
                        routes: &self.descriptors,
                    };
                    return (route.handler)(&ctx);
                }
            }
        }

        // Check if path exists with another HTTP method (e.g. GET on POST-only or vice-versa)
        let ansi = ansi_enabled(req);
        let base_url = req.base_url();
        let mut tui = Tui::new(ansi);
        tui.alert(
            AlertKind::Error,
            &format!("Route inconnue : {} {}", req.method, req.path),
        )
        .blank();

        let cmds: Vec<(String, String)> = self
            .descriptors
            .iter()
            .map(|r| {
                (
                    r.example_cmd.replace("{base}", &base_url),
                    r.summary.to_string(),
                )
            })
            .collect();
        tui.commands(&cmds);

        ScreenResult::Text(Response::text(404, "Not Found", tui.build()))
    }
}

fn match_pattern(pattern: &str, path: &str) -> Option<HashMap<String, String>> {
    let pat_segs: Vec<&str> = pattern.split('/').filter(|s| !s.is_empty()).collect();
    let path_segs: Vec<&str> = path.split('/').filter(|s| !s.is_empty()).collect();
    if pat_segs.len() != path_segs.len() {
        return None;
    }

    let mut params = HashMap::new();
    for (p, v) in pat_segs.iter().zip(path_segs.iter()) {
        if let Some(name) = p.strip_prefix(':') {
            params.insert(name.to_string(), (*v).to_string());
        } else if p != v {
            return None;
        }
    }
    Some(params)
}
