use crate::http::{begin_chunked_text, end_chunked, write_chunk, Response};
use crate::museum::{find_exhibit_index, Exhibit, Wing, EXHIBITS};
use crate::router::{CurlRouter, RouteContext, ScreenResult};
use crate::tui::{AlertKind, Tui};
use std::thread;
use std::time::Duration;

const ASCII_LOGO: &[&str] = &[
    r" _   _ ____ ___   ____   ___ ____   __  ",
    r"| \ | |  _ \_ _| |___ \ / _ \___ \ / /_ ",
    r"|  \| | | | | |    __) | | | |__) | '_ \",
    r"| |\  | |_| | |   / __/| |_| / __/| (_) |",
    r"|_| \_|____/___| |_____|\___/_____|\___/ ",
];

/// Registers every curl screen in mirror of the Angular application.
pub fn build_router() -> CurlRouter {
    let mut router = CurlRouter::new();
    router
        .add(
            "GET",
            "/",
            "curl -sL {base}",
            "Accueil, presentation et liste des commandes",
            home_screen,
        )
        .add(
            "GET",
            "/frise",
            "curl -sL {base}/frise",
            "Frise chronologique 2005 -> 2046 (?aile=tech&lore=1)",
            frise_screen,
        )
        .add(
            "GET",
            "/frise/:id",
            "curl -sL {base}/frise/2006",
            "Cartel detaille d'une annee (ou dossier ?lore=1)",
            frise_detail_screen,
        )
        .add(
            "GET",
            "/likes",
            "curl -sL {base}/likes",
            "Afficher le nombre de likes partage web et terminal",
            likes_get_screen,
        )
        .add(
            "POST",
            "/likes",
            "curl -sL -X POST {base}/likes",
            "Ajouter un like (+1, visible web + terminal)",
            likes_inc_screen,
        )
        .add(
            "GET",
            "/stats",
            "curl -sL {base}/stats",
            "Statistiques en direct partagees web et curl",
            stats_screen,
        )
        .add(
            "GET",
            "/about",
            "curl -sL {base}/about",
            "A propos du projet et de l'architecture",
            about_screen,
        )
        .add(
            "GET",
            "/demo",
            "curl -sLN {base}/demo",
            "Animation terminal ANSI (< 3s, option -N)",
            demo_anim_screen,
        );
    router
}

fn is_lore_mode(ctx: &RouteContext<'_>) -> bool {
    if let Some(v) = ctx.req.query_param("lore") {
        let lower = v.trim().to_ascii_lowercase();
        return matches!(lower.as_str(), "" | "1" | "true" | "yes" | "oui");
    }
    if let Some(v) = ctx.req.query_param("mode") {
        return v.trim().eq_ignore_ascii_case("lore")
            || v.trim().eq_ignore_ascii_case("archives");
    }
    if let Some(v) = ctx.req.query_param("censure") {
        return matches!(v.trim().to_ascii_lowercase().as_str(), "0" | "false" | "off");
    }
    false
}

fn home_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let snap = ctx.state.snapshot();
    let mut tui = Tui::new(ctx.ansi);

    tui.banner(snap.app_name, snap.tagline, ASCII_LOGO)
        .blank()
        .box_section(
            "Bienvenue dans le terminal",
            &[
                "De retour d'un voyage eclair en 2046, cette application repond en".into(),
                "Angular dans un navigateur et en texte 80 colonnes dans curl.".into(),
                format!(
                    "Explorez les {} pieces de la frise chronologique (2005 -> 2046)",
                    EXHIBITS.len()
                ),
                "en version officielle ou levez la censure avec ?lore=1 !".into(),
            ],
        )
        .blank();

    let cmds: Vec<(String, String)> = ctx
        .routes
        .iter()
        .map(|r| {
            (
                r.example_cmd.replace("{base}", &ctx.base_url),
                r.summary.to_string(),
            )
        })
        .collect();
    tui.commands(&cmds).blank().footer(&format!(
        "Likes: {} | Pieces: {} | Terminal: {} | Web: {} | ?ansi=0 sans couleur",
        snap.likes,
        EXHIBITS.len(),
        snap.curl_hits,
        snap.web_hits
    ));

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn frise_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let lore = is_lore_mode(ctx);
    let raw_wing = ctx
        .req
        .query_param("aile")
        .or_else(|| ctx.req.query_param("wing"))
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("all") && !s.eq_ignore_ascii_case("toutes"));

    let selected_wing = match raw_wing {
        Some(raw) => match Wing::parse(raw) {
            Some(w) => Some(w),
            None => {
                let mut tui = Tui::new(ctx.ansi);
                tui.alert(
                    AlertKind::Error,
                    &format!(
                        "Aile '{raw}' inconnue. Valeurs valides : reliques, tech, ecologie, spatial."
                    ),
                )
                .blank()
                .commands(&[(
                    format!("curl -sL {}/frise", ctx.base_url),
                    "Afficher toutes les ailes de la frise".into(),
                )]);
                return ScreenResult::Text(Response::text(400, "Bad Request", tui.build()));
            }
        },
        None => None,
    };

    let filtered: Vec<&Exhibit> = EXHIBITS
        .iter()
        .filter(|e| selected_wing.is_none_or(|w| e.wing == w))
        .collect();

    let mut tui = Tui::new(ctx.ansi);
    if lore {
        tui.banner(
            "ARCHIVES DECLASSIFIEES — AN-TOINE",
            "La veritable histoire — An -1 BA -> 41 AA (2005 -> 2046)",
            &[],
        );
    } else {
        tui.banner(
            "FRISE CHRONOLOGIQUE — MUSEE 2046",
            "Exposition permanente — Les Reussites de l'Humanite (2005 -> 2046)",
            &[],
        );
    }

    let filter_summary = match selected_wing {
        Some(w) => format!("Aile : {} ({} pieces)", w.label(), filtered.len()),
        None => format!("Toutes les ailes ({} pieces)", filtered.len()),
    };
    tui.blank().section(&filter_summary).blank();

    for (idx, exhibit) in filtered.iter().enumerate() {
        let has_next = idx + 1 < filtered.len();
        if lore {
            let date = format!("{}  ({})", exhibit.year, exhibit.aa_year);
            let note = format!(
                "[DECLASSIFIE] Dossier {} — Officiel barre : {}",
                exhibit.id, exhibit.title_official
            );
            tui.timeline_entry(
                &date,
                exhibit.wing.label(),
                exhibit.title_lore,
                exhibit.lore_text,
                Some(&note),
                true,
                has_next,
            );
        } else {
            let note = format!(
                "▓▓▓▓ ▓▓▓▓▓▓ ▓▓▓  Acces restreint — curl -sL \"{}/frise/{}?lore=1\"",
                ctx.base_url, exhibit.id
            );
            tui.timeline_entry(
                exhibit.year,
                exhibit.wing.label(),
                exhibit.title_official,
                exhibit.official_text,
                Some(&note),
                false,
                has_next,
            );
        }
    }

    let toggle_cmd = match (lore, selected_wing) {
        (false, Some(w)) => (
            format!("curl -sL \"{}/frise?aile={}&lore=1\"", ctx.base_url, w.id()),
            "Lever la censure sur cette aile (Archives An-Toine)".into(),
        ),
        (false, None) => (
            format!("curl -sL \"{}/frise?lore=1\"", ctx.base_url),
            "Lever la censure sur toute la frise (Archives An-Toine)".into(),
        ),
        (true, Some(w)) => (
            format!("curl -sL \"{}/frise?aile={}\"", ctx.base_url, w.id()),
            "Revenir a l'histoire officielle pour cette aile".into(),
        ),
        (true, None) => (
            format!("curl -sL {}/frise", ctx.base_url),
            "Revenir a l'histoire officielle".into(),
        ),
    };

    let lore_suffix = if lore { "&lore=1" } else { "" };
    let detail_suffix = if lore { "?lore=1" } else { "" };
    let first_id = filtered.first().map(|e| e.id).unwrap_or("2006");

    let mut cmds = vec![
        toggle_cmd,
        (
            format!("curl -sL \"{}/frise/{first_id}{detail_suffix}\"", ctx.base_url),
            format!("Ouvrir le cartel detaille de {first_id}"),
        ),
        (
            format!(
                "curl -sL \"{}/frise?aile=reliques{lore_suffix}\"",
                ctx.base_url
            ),
            "Filtrer par aile : reliques | tech | ecologie | spatial".into(),
        ),
        (format!("curl -sL {}", ctx.base_url), "Retour a l'accueil".into()),
    ];
    if selected_wing.is_some() {
        let all_url = if lore {
            format!("curl -sL \"{}/frise?lore=1\"", ctx.base_url)
        } else {
            format!("curl -sL {}/frise", ctx.base_url)
        };
        cmds.insert(2, (all_url, "Afficher toutes les ailes".into()));
    }

    tui.blank()
        .commands(&cmds)
        .blank()
        .footer("Ailes: reliques, tech, ecologie, spatial | ?lore=1 archives | ?ansi=0");

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn frise_detail_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let raw_id = ctx.params.get("id").map(String::as_str).unwrap_or("");
    let lore = is_lore_mode(ctx);
    let mut tui = Tui::new(ctx.ansi);

    let Some(idx) = find_exhibit_index(raw_id) else {
        let ids: Vec<&str> = EXHIBITS.iter().map(|e| e.id).collect();
        tui.alert(
            AlertKind::Error,
            &format!("Piece '{raw_id}' introuvable dans la frise."),
        )
        .blank()
        .box_section("Annees disponibles", &[ids.join(", ")])
        .blank()
        .commands(&[(
            format!("curl -sL {}/frise", ctx.base_url),
            "Parcourir toute la frise chronologique".into(),
        )]);
        return ScreenResult::Text(Response::text(404, "Not Found", tui.build()));
    };

    let exhibit = &EXHIBITS[idx];
    if lore {
        tui.banner(
            &format!("DOSSIER DECLASSIFIE N° {}", exhibit.id),
            &format!("{} ({}) — {}", exhibit.year, exhibit.aa_year, exhibit.wing.label()),
            &[],
        )
        .blank()
        .alert(
            AlertKind::Info,
            &format!("Titre officiel barre : {}", exhibit.title_official),
        )
        .blank()
        .box_section(
            exhibit.title_lore,
            &[exhibit.lore_text.into()],
        );
    } else {
        tui.banner(
            &format!("CARTEL DE MUSEE — INV. {}", exhibit.id),
            &format!("{} — {}", exhibit.year, exhibit.wing.label()),
            &[],
        )
        .blank()
        .box_section(
            exhibit.title_official,
            &[
                exhibit.official_text.into(),
                String::new(),
                "▓▓▓▓▓▓ ▓▓▓▓▓▓▓▓▓ ▓▓▓▓   [ACCES RESTREINT]".into(),
            ],
        );
    }

    let suffix = if lore { "?lore=1" } else { "" };
    let mut cmds = Vec::new();
    if lore {
        cmds.push((
            format!("curl -sL {}/frise/{}", ctx.base_url, exhibit.id),
            "Revenir au cartel officiel".into(),
        ));
    } else {
        cmds.push((
            format!("curl -sL \"{}/frise/{}?lore=1\"", ctx.base_url, exhibit.id),
            "Lever la censure sur cette piece (Archives An-Toine)".into(),
        ));
    }
    if idx > 0 {
        let prev = &EXHIBITS[idx - 1];
        cmds.push((
            format!("curl -sL \"{}/frise/{}{suffix}\"", ctx.base_url, prev.id),
            format!("Piece precedente : {} ({})", prev.year, prev.id),
        ));
    }
    if idx + 1 < EXHIBITS.len() {
        let next = &EXHIBITS[idx + 1];
        cmds.push((
            format!("curl -sL \"{}/frise/{}{suffix}\"", ctx.base_url, next.id),
            format!("Piece suivante : {} ({})", next.year, next.id),
        ));
    }
    cmds.push((
        format!("curl -sL \"{}/frise{suffix}\"", ctx.base_url),
        "Retour a la frise complete".into(),
    ));

    tui.blank().commands(&cmds).blank().footer(&format!(
        "Piece {}/{} | Aile : {} | ?ansi=0 sans couleur",
        idx + 1,
        EXHIBITS.len(),
        exhibit.wing.label()
    ));

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn about_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let mut tui = Tui::new(ctx.ansi);
    tui.banner("A PROPOS", "La Chaine du Savoir - Nuit de l'Info 2026", &[])
        .blank()
        .box_section(
            "Architecture frugale",
            &[
                "Un seul binaire statique Rust (FROM scratch) sert a la fois :".into(),
                "  * Le frontend Angular pre-compresse en gzip pour les navigateurs".into(),
                "  * La frise chronologique et les ecrans 80 cols UTF-8 pour curl".into(),
                "  * L'API /api/* partageant les likes et statistiques en direct".into(),
            ],
        )
        .blank()
        .table(
            &["Composant", "Client cible", "Format de sortie"],
            &[
                vec!["Angular 22".into(), "Navigateur".into(), "SPA HTML/JS/CSS (gzip)".into()],
                vec!["Routeur curl".into(), "Terminal (CLI)".into(), "text/plain UTF-8 80 cols".into()],
                vec!["API /api/*".into(), "Angular + outils".into(), "application/json".into()],
            ],
        )
        .blank()
        .commands(&[
            (format!("curl -sL {}/frise", ctx.base_url), "Explorer la frise chronologique".into()),
            (format!("curl -sL {}", ctx.base_url), "Retour a l'accueil".into()),
        ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn stats_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let snap = ctx.state.snapshot();
    let mut tui = Tui::new(ctx.ansi);

    tui.banner("STATISTIQUES EN DIRECT", "Etat partage entre Angular et curl", &[])
        .blank()
        .box_section(
            "Resume temps reel",
            &[
                format!("Likes (web + terminal)   : {}", snap.likes),
                format!("Requetes terminal (curl) : {}", snap.curl_hits),
                format!("Requetes navigateur      : {}", snap.web_hits),
                format!("Pieces dans la frise     : {}", EXHIBITS.len()),
            ],
        )
        .blank()
        .section("Repartition de la frise par aile")
        .blank();

    let total_exhibits = EXHIBITS.len() as u64;
    for wing in Wing::ALL {
        let count = EXHIBITS.iter().filter(|e| e.wing == wing).count() as u64;
        tui.progress_bar(wing.label(), count, total_exhibits);
    }

    tui.blank().commands(&[
        (
            format!("curl -sL -X POST {}/likes", ctx.base_url),
            "Ajouter un like puis relancer /stats".into(),
        ),
        (
            format!("curl -sL {}/frise", ctx.base_url),
            "Parcourir la frise chronologique".into(),
        ),
        (format!("curl -sL {}", ctx.base_url), "Retour a l'accueil".into()),
    ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn demo_anim_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let ansi = ctx.ansi;
    let base_url = ctx.base_url.clone();

    ScreenResult::Stream(Box::new(move |stream| {
        begin_chunked_text(stream)?;

        let mut header = Tui::new(ansi);
        header
            .banner(
                "VOYAGE ECLAIR 2006 -> 2046",
                "Streaming HTTP progressif sur 80 colonnes (< 3s)",
                ASCII_LOGO,
            )
            .blank();
        write_chunk(stream, header.build().as_bytes())?;

        let steps = [
            "2006 : Naissance de la Nuit de l'Info & 3G",
            "2016 : AlphaGo & Ondes Gravitationnelles",
            "2026 : Quantique, Fusion & 20e Nuit de l'Info",
            "2036 : Internet Quantique Mondial",
            "2046 : Inauguration du Musee des Reussites !",
        ];

        for (idx, label) in steps.iter().enumerate() {
            thread::sleep(Duration::from_millis(350));
            let mut step_tui = Tui::new(ansi);
            step_tui.progress_bar(label, (idx + 1) as u64, steps.len() as u64);
            write_chunk(stream, step_tui.build().as_bytes())?;
        }

        let mut end = Tui::new(ansi);
        end.blank().alert(
            AlertKind::Success,
            &format!("Voyage termine ! Explorez la frise : curl -sL {base_url}/frise"),
        );
        write_chunk(stream, end.build().as_bytes())?;
        end_chunked(stream)
    }))
}

fn likes_get_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let likes = ctx.state.likes();
    let mut tui = Tui::new(ctx.ansi);
    tui.banner("LIKES PARTAGES", "Synchronises entre le web et curl", &[])
        .blank()
        .box_section("Total actuel", &[format!("Likes : {likes}")])
        .blank()
        .commands(&[
            (
                format!("curl -sL -X POST {}/likes", ctx.base_url),
                "Ajouter un like (+1)".into(),
            ),
            (
                format!("curl -sL {}/api/likes", ctx.base_url),
                "Lire le total en JSON (API Angular)".into(),
            ),
            (format!("curl -sL {}", ctx.base_url), "Retour a l'accueil".into()),
        ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn likes_inc_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let likes = ctx.state.increment_likes();
    let mut tui = Tui::new(ctx.ansi);
    tui.banner("LIKES PARTAGES", "Synchronises entre le web et curl", &[])
        .blank()
        .alert(
            AlertKind::Success,
            &format!("Like ajoute ! Nouveau total : {likes}"),
        )
        .blank()
        .commands(&[
            (
                format!("curl -sL -X POST {}/likes", ctx.base_url),
                "Ajouter un autre like (+1)".into(),
            ),
            (
                format!("curl -sL {}/api/likes", ctx.base_url),
                "Verifier en JSON (consomme par Angular)".into(),
            ),
        ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::http::{parse_urlencoded, Request};
    use crate::state::SharedState;
    use crate::tui::{strip_ansi, visual_width, MAX_COLS};
    use std::collections::HashMap;

    fn req(method: &str, target: &str, body: &str) -> Request {
        let (path, raw_query) = match target.split_once('?') {
            Some((p, q)) => (p, q),
            None => (target, ""),
        };
        let mut headers = HashMap::new();
        headers.insert("user-agent".into(), "curl/8.7.1".into());
        headers.insert("accept".into(), "*/*".into());
        headers.insert("host".into(), "ndi2026.example.org".into());
        Request {
            method: method.into(),
            path: path.into(),
            query: parse_urlencoded(raw_query),
            headers,
            body: body.as_bytes().to_vec(),
        }
    }

    #[test]
    fn all_static_screens_respect_80_cols_and_no_html() {
        let router = build_router();
        let state = SharedState::new();
        let cases = [
            ("GET", "/", ""),
            ("GET", "/about", ""),
            ("GET", "/frise", ""),
            ("GET", "/frise?lore=1", ""),
            ("GET", "/frise?aile=tech", ""),
            ("GET", "/frise?aile=spatial&lore=1", ""),
            ("GET", "/frise?aile=inconnue", ""),
            ("GET", "/frise/2006", ""),
            ("GET", "/frise/2025", ""),
            ("GET", "/frise/2046?lore=1", ""),
            ("GET", "/frise/9999", ""),
            ("GET", "/likes", ""),
            ("POST", "/likes", ""),
            ("GET", "/stats", ""),
            ("GET", "/inconnue", ""),
        ];

        for (method, target, body) in cases {
            let result = router.dispatch(&req(method, target, body), &state);
            let ScreenResult::Text(resp) = result else {
                panic!("Expected static text response for {method} {target}");
            };
            assert_eq!(resp.content_type, "text/plain; charset=utf-8");
            let text = String::from_utf8(resp.body).expect("valid UTF-8");
            let lower = text.to_ascii_lowercase();
            assert!(!lower.contains("<html"), "HTML found in {method} {target}");
            assert!(!lower.contains("<!doctype"), "DOCTYPE found in {method} {target}");
            assert!(!lower.contains("<div"), "<div> found in {method} {target}");

            for (idx, line) in text.lines().enumerate() {
                let w = visual_width(line);
                assert!(
                    w <= MAX_COLS,
                    "{method} {target} line {} has width {} > {}: {:?}",
                    idx + 1,
                    w,
                    MAX_COLS,
                    strip_ansi(line)
                );
            }
        }

        // Verify POST /likes mutated shared state and /quiz is removed (404)
        assert_eq!(state.likes(), 1);
        let ScreenResult::Text(quiz_resp) = router.dispatch(&req("GET", "/quiz", ""), &state)
        else {
            panic!("Expected 404 text for /quiz");
        };
        assert_eq!(quiz_resp.status, 404);
    }
}
