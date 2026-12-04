use crate::http::{begin_chunked_text, end_chunked, write_chunk, Response};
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

/// Registers every curl screen (Palier 1: /, Palier 2: parcours, Palier 3: POST, Palier 4: anim).
/// Add new routes here in mirror of your Angular `app.routes.ts`.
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
            "/about",
            "curl -sL {base}/about",
            "A propos du projet et de l'architecture",
            about_screen,
        )
        .add(
            "GET",
            "/quiz",
            "curl -sL {base}/quiz",
            "Parcourir le quiz interactif",
            quiz_list_screen,
        )
        .add(
            "GET",
            "/quiz/:id",
            "curl -sL {base}/quiz/1",
            "Afficher une question precise (1 a 3)",
            quiz_detail_screen,
        )
        .add(
            "POST",
            "/quiz/:id",
            "curl -sL -d \"reponse=b\" {base}/quiz/1",
            "Voter sur une question (visible web + terminal)",
            quiz_vote_screen,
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
            "/demo",
            "curl -sLN {base}/demo",
            "Animation terminal ANSI (< 3s, option -N)",
            demo_anim_screen,
        );
    router
}

fn home_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let snap = ctx.state.snapshot();
    let mut tui = Tui::new(ctx.ansi);

    tui.banner(snap.app_name, snap.tagline, ASCII_LOGO)
        .blank()
        .box_section(
            "Bienvenue dans le terminal",
            &[
                "Cette application repond en Angular dans un navigateur et en texte".into(),
                "mis en page sur 80 colonnes lorsqu'elle est appelee avec curl.".into(),
                "Les donnees et likes sont partages en direct entre les deux modes.".into(),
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
        "Likes: {} | Terminal: {} | Web: {} | Votes: {} | ?ansi=0 sans couleur",
        snap.likes,
        snap.curl_hits,
        snap.web_hits,
        snap.total_votes()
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
                "  * Les ecrans terminal 80 colonnes UTF-8 pour curl".into(),
                "  * L'API /api/* partageant le meme etat en memoire".into(),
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
            (format!("curl -sL {}/quiz", ctx.base_url), "Passer au quiz interactif".into()),
            (format!("curl -sL {}", ctx.base_url), "Retour a l'accueil".into()),
        ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn quiz_list_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let snap = ctx.state.snapshot();
    let mut tui = Tui::new(ctx.ansi);
    tui.banner("QUIZ INTERACTIF", "Repondez depuis curl ou depuis le site web", &[])
        .blank();

    let rows: Vec<Vec<String>> = snap
        .questions
        .iter()
        .map(|q| {
            let votes: u64 = q.options.iter().map(|o| o.votes).sum();
            vec![
                format!("#{}", q.id),
                q.prompt.to_string(),
                format!("{votes} vote(s)"),
            ]
        })
        .collect();

    tui.table(&["ID", "Question", "Votes"], &rows)
        .blank()
        .commands(&[
            (
                format!("curl -sL {}/quiz/1", ctx.base_url),
                "Voir les choix de la question 1".into(),
            ),
            (
                format!("curl -sL -d \"reponse=b\" {}/quiz/1", ctx.base_url),
                "Voter directement pour l'option b sur la question 1".into(),
            ),
            (
                format!("curl -sL {}/stats", ctx.base_url),
                "Voir les resultats en direct".into(),
            ),
        ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn quiz_detail_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let id: u32 = ctx
        .params
        .get("id")
        .and_then(|s| s.parse().ok())
        .unwrap_or(0);
    let snap = ctx.state.snapshot();
    let mut tui = Tui::new(ctx.ansi);

    let Some(q) = snap.questions.iter().find(|q| q.id == id) else {
        tui.alert(AlertKind::Error, &format!("Question #{id} introuvable."))
            .blank()
            .commands(&[(
                format!("curl -sL {}/quiz", ctx.base_url),
                "Lister toutes les questions".into(),
            )]);
        return ScreenResult::Text(Response::text(404, "Not Found", tui.build()));
    };

    let total: u64 = q.options.iter().map(|o| o.votes).sum();
    tui.banner(&format!("QUESTION #{}", q.id), q.prompt, &[])
        .blank();

    let rows: Vec<Vec<String>> = q
        .options
        .iter()
        .map(|o| vec![o.key.to_uppercase(), o.label.to_string(), o.votes.to_string()])
        .collect();
    tui.table(&["Choix", "Proposition", "Votes"], &rows).blank();

    for opt in &q.options {
        tui.progress_bar(&format!("Option {}", opt.key.to_uppercase()), opt.votes, total);
    }

    tui.blank().commands(&[
        (
            format!("curl -sL -d \"reponse=a\" {}/quiz/{}", ctx.base_url, q.id),
            "Voter pour l'option A (remplacez a par b ou c)".into(),
        ),
        (
            format!("curl -sL {}/quiz", ctx.base_url),
            "Retour a la liste des questions".into(),
        ),
    ]);

    ScreenResult::Text(Response::text(200, "OK", tui.build()))
}

fn quiz_vote_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let id: u32 = ctx
        .params
        .get("id")
        .and_then(|s| s.parse().ok())
        .unwrap_or(0);
    let fields = ctx.req.form_fields();
    let choice = fields
        .get("reponse")
        .or_else(|| fields.get("answer"))
        .or_else(|| fields.get("choice"))
        .map(String::as_str)
        .unwrap_or("");

    let mut tui = Tui::new(ctx.ansi);
    match ctx.state.submit_answer(id, choice, "curl") {
        Ok(outcome) => {
            let verdict = if outcome.is_correct {
                format!(
                    "Bonne reponse ! '{}' ({}) enregistree.",
                    outcome.chosen_key, outcome.chosen_label
                )
            } else {
                format!(
                    "Vote '{}' ({}) enregistre. Essayez une autre piste !",
                    outcome.chosen_key, outcome.chosen_label
                )
            };

            tui.banner(
                &format!("VOTE ENREGISTRE - QUESTION #{}", outcome.question_id),
                "Modification partagee en direct sur le terminal et sur le web",
                &[],
            )
            .blank()
            .alert(AlertKind::Success, &verdict)
            .blank();

            let snap = ctx.state.snapshot();
            if let Some(q) = snap.questions.iter().find(|q| q.id == outcome.question_id) {
                tui.section("Repartition mise a jour").blank();
                for opt in &q.options {
                    tui.progress_bar(
                        &format!("{} - {}", opt.key.to_uppercase(), opt.label),
                        opt.votes,
                        outcome.total_votes,
                    );
                }
            }

            tui.blank().commands(&[
                (
                    format!("curl -sL {}/stats", ctx.base_url),
                    "Voir les statistiques globales".into(),
                ),
                (
                    format!("curl -sL {}/api/state", ctx.base_url),
                    "Verifier le meme etat en JSON (consomme par Angular)".into(),
                ),
            ]);

            ScreenResult::Text(Response::text(200, "OK", tui.build()))
        }
        Err(err) => {
            tui.alert(AlertKind::Error, &err)
                .blank()
                .commands(&[(
                    format!("curl -sL -d \"reponse=b\" {}/quiz/1", ctx.base_url),
                    "Exemple de requete POST valide".into(),
                )]);
            ScreenResult::Text(Response::text(400, "Bad Request", tui.build()))
        }
    }
}

fn stats_screen(ctx: &RouteContext<'_>) -> ScreenResult {
    let snap = ctx.state.snapshot();
    let mut tui = Tui::new(ctx.ansi);

    tui.banner("STATISTIQUES EN DIRECT", "Etat partage entre Angular et curl", &[])
        .blank();

    let last = snap
        .last_action
        .as_deref()
        .unwrap_or("Aucune interaction enregistree pour le moment.");

    tui.box_section(
        "Resume temps reel",
        &[
            format!("Likes (web + terminal)   : {}", snap.likes),
            format!("Requetes terminal (curl) : {}", snap.curl_hits),
            format!("Requetes navigateur      : {}", snap.web_hits),
            format!("Total des votes          : {}", snap.total_votes()),
            format!("Derniere action          : {last}"),
        ],
    )
    .blank()
    .section("Progression par question")
    .blank();

    let total_all = snap.total_votes().max(1);
    for q in &snap.questions {
        let q_votes: u64 = q.options.iter().map(|o| o.votes).sum();
        tui.progress_bar(&format!("Question #{}", q.id), q_votes, total_all);
    }

    tui.blank().commands(&[
        (
            format!("curl -sL -d \"reponse=b\" {}/quiz/1", ctx.base_url),
            "Enregistrer un vote puis relancer /stats".into(),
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
                "PANACHE - STREAMING HTTP",
                "Animation progressive sur 80 colonnes (< 3s)",
                ASCII_LOGO,
            )
            .blank();
        write_chunk(stream, header.build().as_bytes())?;

        let steps = [
            "Initialisation du serveur statique Rust (FROM scratch)",
            "Chargement du bundle Angular pre-compresse (gzip)",
            "Synchronisation de l'etat partage web + terminal",
            "Verification de la mise en page 80 colonnes UTF-8",
            "Pret pour le jury !",
        ];

        for (idx, label) in steps.iter().enumerate() {
            thread::sleep(Duration::from_millis(350));
            let mut step_tui = Tui::new(ansi);
            step_tui.progress_bar(label, (idx + 1) as u64, steps.len() as u64);
            write_chunk(stream, step_tui.build().as_bytes())?;
        }

        let mut end = Tui::new(ansi);
        end.blank()
            .alert(
                AlertKind::Success,
                &format!("Animation terminee ! Revenez a l'accueil : curl -sL {base_url}"),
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
        .box_section(
            "Total actuel",
            &[format!("Likes : {likes}")],
        )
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
    use crate::http::Request;
    use crate::state::SharedState;
    use crate::tui::{strip_ansi, visual_width, MAX_COLS};
    use std::collections::HashMap;

    fn req(method: &str, path: &str, body: &str) -> Request {
        let mut headers = HashMap::new();
        headers.insert("user-agent".into(), "curl/8.7.1".into());
        headers.insert("accept".into(), "*/*".into());
        headers.insert("host".into(), "ndi2026.example.org".into());
        Request {
            method: method.into(),
            path: path.into(),
            query: HashMap::new(),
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
            ("GET", "/quiz", ""),
            ("GET", "/quiz/1", ""),
            ("POST", "/quiz/1", "reponse=b"),
            ("GET", "/likes", ""),
            ("POST", "/likes", ""),
            ("GET", "/stats", ""),
            ("GET", "/inconnue", ""),
        ];

        for (method, path, body) in cases {
            let result = router.dispatch(&req(method, path, body), &state);
            let ScreenResult::Text(resp) = result else {
                panic!("Expected static text response for {method} {path}");
            };
            assert_eq!(resp.content_type, "text/plain; charset=utf-8");
            let text = String::from_utf8(resp.body).expect("valid UTF-8");
            let lower = text.to_ascii_lowercase();
            assert!(!lower.contains("<html"), "HTML found in {method} {path}");
            assert!(!lower.contains("<!doctype"), "DOCTYPE found in {method} {path}");
            assert!(!lower.contains("<div"), "<div> found in {method} {path}");

            for (idx, line) in text.lines().enumerate() {
                let w = visual_width(line);
                assert!(
                    w <= MAX_COLS,
                    "{method} {path} line {} has width {} > {}: {:?}",
                    idx + 1,
                    w,
                    MAX_COLS,
                    strip_ansi(line)
                );
            }
        }

        // Verify POST mutated shared state
        assert_eq!(state.snapshot().total_votes(), 1);
        assert_eq!(state.likes(), 1);
    }
}
