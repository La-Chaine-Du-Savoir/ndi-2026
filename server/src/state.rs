use crate::http::json_escape;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::RwLock;

#[derive(Debug, Clone)]
pub struct QuizOption {
    pub key: &'static str,
    pub label: &'static str,
    pub votes: u64,
}

#[derive(Debug, Clone)]
pub struct QuizQuestion {
    pub id: u32,
    pub prompt: &'static str,
    pub correct: &'static str,
    pub options: Vec<QuizOption>,
}

#[allow(dead_code)]
#[derive(Debug, Clone)]
pub struct VoteOutcome {
    pub question_id: u32,
    pub chosen_key: String,
    pub chosen_label: String,
    pub is_correct: bool,
    pub option_votes: u64,
    pub total_votes: u64,
}

#[derive(Debug)]
pub struct AppState {
    pub app_name: &'static str,
    pub tagline: &'static str,
    pub questions: Vec<QuizQuestion>,
    pub last_action: Option<String>,
}

pub struct SharedState {
    inner: RwLock<AppState>,
    curl_hits: AtomicU64,
    web_hits: AtomicU64,
}

impl SharedState {
    pub fn new() -> Self {
        Self {
            inner: RwLock::new(AppState::default()),
            curl_hits: AtomicU64::new(0),
            web_hits: AtomicU64::new(0),
        }
    }

    pub fn record_curl_hit(&self) {
        self.curl_hits.fetch_add(1, Ordering::Relaxed);
    }

    pub fn record_web_hit(&self) {
        self.web_hits.fetch_add(1, Ordering::Relaxed);
    }

    pub fn snapshot(&self) -> AppStateSnapshot {
        let s = self.inner.read().expect("state lock poisoned");
        AppStateSnapshot {
            app_name: s.app_name,
            tagline: s.tagline,
            curl_hits: self.curl_hits.load(Ordering::Relaxed),
            web_hits: self.web_hits.load(Ordering::Relaxed),
            questions: s.questions.clone(),
            last_action: s.last_action.clone(),
        }
    }

    pub fn submit_answer(&self, question_id: u32, raw_choice: &str, source: &str) -> Result<VoteOutcome, String> {
        let choice = raw_choice.trim().to_ascii_lowercase();
        if choice.is_empty() {
            return Err("Parametre 'reponse' manquant (ex: -d \"reponse=a\").".into());
        }

        let mut s = self.inner.write().expect("state lock poisoned");
        let Some(q) = s.questions.iter_mut().find(|q| q.id == question_id) else {
            return Err(format!("Question #{question_id} introuvable."));
        };

        let Some(opt) = q.options.iter_mut().find(|o| o.key == choice) else {
            let valid: Vec<&str> = q.options.iter().map(|o| o.key).collect();
            return Err(format!(
                "Reponse '{}' invalide. Choix possibles : {}.",
                choice,
                valid.join(", ")
            ));
        };

        opt.votes += 1;
        let chosen_label = opt.label.to_string();
        let option_votes = opt.votes;
        let is_correct = opt.key == q.correct;
        let total_votes: u64 = q.options.iter().map(|o| o.votes).sum();

        s.last_action = Some(format!(
            "Question #{question_id} -> reponse '{choice}' via {source}"
        ));

        Ok(VoteOutcome {
            question_id,
            chosen_key: choice,
            chosen_label,
            is_correct,
            option_votes,
            total_votes,
        })
    }

    pub fn to_json(&self) -> String {
        let snap = self.snapshot();
        let mut out = String::with_capacity(1024);
        out.push('{');
        out.push_str(&format!(
            "\"appName\":{},\"tagline\":{},\"curlHits\":{},\"webHits\":{},",
            json_escape(snap.app_name),
            json_escape(snap.tagline),
            snap.curl_hits,
            snap.web_hits
        ));
        match &snap.last_action {
            Some(act) => out.push_str(&format!("\"lastAction\":{},", json_escape(act))),
            None => out.push_str("\"lastAction\":null,"),
        }
        out.push_str("\"questions\":[");
        for (qi, q) in snap.questions.iter().enumerate() {
            if qi > 0 {
                out.push(',');
            }
            let total: u64 = q.options.iter().map(|o| o.votes).sum();
            out.push_str(&format!(
                "{{\"id\":{},\"prompt\":{},\"totalVotes\":{},\"options\":[",
                q.id,
                json_escape(q.prompt),
                total
            ));
            for (oi, o) in q.options.iter().enumerate() {
                if oi > 0 {
                    out.push(',');
                }
                out.push_str(&format!(
                    "{{\"key\":{},\"label\":{},\"votes\":{}}}",
                    json_escape(o.key),
                    json_escape(o.label),
                    o.votes
                ));
            }
            out.push_str("]}");
        }
        out.push_str("]}");
        out
    }
}

#[derive(Debug, Clone)]
pub struct AppStateSnapshot {
    pub app_name: &'static str,
    pub tagline: &'static str,
    pub curl_hits: u64,
    pub web_hits: u64,
    pub questions: Vec<QuizQuestion>,
    pub last_action: Option<String>,
}

impl AppStateSnapshot {
    pub fn total_votes(&self) -> u64 {
        self.questions
            .iter()
            .flat_map(|q| q.options.iter())
            .map(|o| o.votes)
            .sum()
    }
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            app_name: "NDI 2026 - La Chaine du Savoir",
            tagline: "Une meme application web et terminal, ultra-legere et ouverte a tous.",
            last_action: None,
            questions: vec![
                QuizQuestion {
                    id: 1,
                    prompt: "Quel en-tete HTTP permet de distinguer un navigateur de curl ?",
                    correct: "b",
                    options: vec![
                        QuizOption { key: "a", label: "Content-Length", votes: 0 },
                        QuizOption { key: "b", label: "User-Agent et Accept", votes: 0 },
                        QuizOption { key: "c", label: "Cache-Control", votes: 0 },
                    ],
                },
                QuizQuestion {
                    id: 2,
                    prompt: "Quelle largeur maximale garantit une lecture propre en terminal ?",
                    correct: "a",
                    options: vec![
                        QuizOption { key: "a", label: "80 colonnes UTF-8", votes: 0 },
                        QuizOption { key: "b", label: "160 colonnes ASCII", votes: 0 },
                        QuizOption { key: "c", label: "Illimitee avec HTML", votes: 0 },
                    ],
                },
                QuizQuestion {
                    id: 3,
                    prompt: "Comment obtenir une image Docker minimale en production ?",
                    correct: "c",
                    options: vec![
                        QuizOption { key: "a", label: "Image Ubuntu complete", votes: 0 },
                        QuizOption { key: "b", label: "Node.js + node_modules", votes: 0 },
                        QuizOption { key: "c", label: "Multi-stage + binaire statique FROM scratch", votes: 0 },
                    ],
                },
            ],
        }
    }
}
