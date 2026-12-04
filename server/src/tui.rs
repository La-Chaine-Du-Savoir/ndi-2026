pub const MAX_COLS: usize = 80;

/// Standard 16-color ANSI codes (widely supported in terminals and jury logs).
#[allow(dead_code)]
pub struct Palette {
    pub reset: &'static str,
    pub bold: &'static str,
    pub dim: &'static str,
    pub cyan: &'static str,
    pub green: &'static str,
    pub yellow: &'static str,
    pub red: &'static str,
    pub magenta: &'static str,
    pub blue: &'static str,
}

impl Palette {
    pub const COLOR: Self = Self {
        reset: "\x1b[0m",
        bold: "\x1b[1m",
        dim: "\x1b[2m",
        cyan: "\x1b[36m",
        green: "\x1b[32m",
        yellow: "\x1b[33m",
        red: "\x1b[31m",
        magenta: "\x1b[35m",
        blue: "\x1b[34m",
    };

    pub const PLAIN: Self = Self {
        reset: "",
        bold: "",
        dim: "",
        cyan: "",
        green: "",
        yellow: "",
        red: "",
        magenta: "",
        blue: "",
    };

    pub fn new(ansi: bool) -> Self {
        if ansi { Self::COLOR } else { Self::PLAIN }
    }
}

#[allow(dead_code)]
#[derive(Debug, Clone, Copy)]
pub enum AlertKind {
    Success,
    Info,
    Error,
}

/// Fluent 80-column terminal layout builder.
/// Guarantees every emitted line has visual width <= 80 columns (ignoring ANSI codes).
pub struct Tui {
    pub p: Palette,
    lines: Vec<String>,
}

#[allow(dead_code)]
impl Tui {
    pub fn new(ansi: bool) -> Self {
        Self {
            p: Palette::new(ansi),
            lines: Vec::new(),
        }
    }

    pub fn blank(&mut self) -> &mut Self {
        self.lines.push(String::new());
        self
    }

    pub fn divider(&mut self) -> &mut Self {
        self.lines
            .push(format!("{}{}{}", self.p.dim, "─".repeat(MAX_COLS), self.p.reset));
        self
    }

    pub fn banner(&mut self, title: &str, subtitle: &str, ascii: &[&str]) -> &mut Self {
        let inner = MAX_COLS - 2;
        let top = format!("{}╔{}╗{}", self.p.cyan, "═".repeat(inner), self.p.reset);
        let bot = format!("{}╚{}╝{}", self.p.cyan, "═".repeat(inner), self.p.reset);
        self.lines.push(top);

        for art in ascii {
            let trimmed = truncate_visible(art, inner - 2);
            let centered = center_visible(&trimmed, inner);
            self.lines.push(format!(
                "{}║{}{}{}{}{}║{}",
                self.p.cyan, self.p.bold, self.p.cyan, centered, self.p.reset, self.p.cyan, self.p.reset
            ));
        }

        if !ascii.is_empty() {
            self.lines.push(format!(
                "{}╟{}╢{}",
                self.p.cyan,
                "─".repeat(inner),
                self.p.reset
            ));
        }

        for line in wrap_plain(title, inner - 2) {
            let centered = center_visible(&line, inner);
            self.lines.push(format!(
                "{}║{}{}{}{}║{}",
                self.p.cyan, self.p.bold, centered, self.p.reset, self.p.cyan, self.p.reset
            ));
        }

        for line in wrap_plain(subtitle, inner - 2) {
            let centered = center_visible(&line, inner);
            self.lines.push(format!(
                "{}║{}{}{}{}║{}",
                self.p.cyan, self.p.dim, centered, self.p.reset, self.p.cyan, self.p.reset
            ));
        }

        self.lines.push(bot);
        self
    }

    pub fn section(&mut self, title: &str) -> &mut Self {
        let prefix = format!("▸ {title} ");
        let prefix_w = visual_width(&prefix);
        let fill = MAX_COLS.saturating_sub(prefix_w);
        self.lines.push(format!(
            "{}{}{}{}{}{}",
            self.p.bold,
            self.p.yellow,
            truncate_visible(&prefix, MAX_COLS),
            self.p.reset,
            self.p.dim,
            format!("{}{}", "─".repeat(fill), self.p.reset)
        ));
        self
    }

    pub fn paragraph(&mut self, text: &str) -> &mut Self {
        for raw_line in text.lines() {
            if raw_line.trim().is_empty() {
                self.lines.push(String::new());
            } else {
                for wrapped in wrap_plain(raw_line, MAX_COLS) {
                    self.lines.push(wrapped);
                }
            }
        }
        self
    }

    pub fn box_section(&mut self, title: &str, body_lines: &[String]) -> &mut Self {
        let inner = MAX_COLS - 4; // "│ " + content + " │"
        let header_label = if title.is_empty() {
            String::new()
        } else {
            format!(" {} ", truncate_visible(title, MAX_COLS - 6))
        };
        let header_w = visual_width(&header_label);
        let left_bar = 1usize;
        let right_bar = (MAX_COLS - 2).saturating_sub(left_bar + header_w);

        self.lines.push(format!(
            "{}╭{}{}{}{}{}{}╮{}",
            self.p.blue,
            "─".repeat(left_bar),
            self.p.bold,
            self.p.cyan,
            header_label,
            self.p.reset,
            format!("{}{}", self.p.blue, "─".repeat(right_bar)),
            self.p.reset
        ));

        for raw in body_lines {
            for wrapped in wrap_preserving_ansi(raw, inner) {
                let w = visual_width(&wrapped);
                let pad = inner.saturating_sub(w);
                self.lines.push(format!(
                    "{}│{} {}{}{} {}│{}",
                    self.p.blue,
                    self.p.reset,
                    wrapped,
                    self.p.reset,
                    " ".repeat(pad),
                    self.p.blue,
                    self.p.reset
                ));
            }
        }

        self.lines.push(format!(
            "{}╰{}╯{}",
            self.p.blue,
            "─".repeat(MAX_COLS - 2),
            self.p.reset
        ));
        self
    }

    pub fn alert(&mut self, kind: AlertKind, msg: &str) -> &mut Self {
        let (color, badge) = match kind {
            AlertKind::Success => (self.p.green, "OK"),
            AlertKind::Info => (self.p.cyan, "INFO"),
            AlertKind::Error => (self.p.red, "ERREUR"),
        };
        let inner = MAX_COLS - 4;
        let prefix = format!("[{badge}] ");
        let full = format!("{prefix}{msg}");
        let top = format!("{color}┌{}┐{}", "─".repeat(MAX_COLS - 2), self.p.reset);
        let bot = format!("{color}└{}┘{}", "─".repeat(MAX_COLS - 2), self.p.reset);
        self.lines.push(top);
        for line in wrap_plain(&full, inner) {
            let pad = inner.saturating_sub(visual_width(&line));
            self.lines.push(format!(
                "{color}│{} {}{line}{}{}{color} │{}",
                self.p.reset,
                self.p.bold,
                self.p.reset,
                " ".repeat(pad),
                self.p.reset
            ));
        }
        self.lines.push(bot);
        self
    }

    /// Renders a strictly 80-column Unicode table.
    pub fn table(&mut self, headers: &[&str], rows: &[Vec<String>]) -> &mut Self {
        let cols = headers.len();
        if cols == 0 {
            return self;
        }
        // Total width = 1 + sum(w + 2) + cols = 3*cols + 1 + sum(w) <= 80
        let budget = MAX_COLS.saturating_sub(3 * cols + 1);
        let mut widths = vec![1usize; cols];

        for (i, h) in headers.iter().enumerate() {
            widths[i] = widths[i].max(visual_width(h));
        }
        for row in rows {
            for (i, cell) in row.iter().take(cols).enumerate() {
                widths[i] = widths[i].max(visual_width(cell));
            }
        }

        let sum: usize = widths.iter().sum();
        if sum < budget {
            let extra = budget - sum;
            widths[cols - 1] += extra;
        } else if sum > budget {
            let mut overflow = sum - budget;
            while overflow > 0 {
                if let Some((idx, _)) = widths
                    .iter()
                    .enumerate()
                    .max_by_key(|&(_, w)| *w)
                    .filter(|&(_, w)| *w > 3)
                {
                    widths[idx] -= 1;
                    overflow -= 1;
                } else {
                    break;
                }
            }
        }

        let top = border_line('┌', '┬', '┐', &widths);
        let mid = border_line('├', '┼', '┤', &widths);
        let bot = border_line('└', '┴', '┘', &widths);

        self.lines.push(format!("{}{top}{}", self.p.dim, self.p.reset));
        self.lines.push(format_table_row(
            &headers.iter().map(|s| (*s).to_string()).collect::<Vec<_>>(),
            &widths,
            self.p.bold,
            self.p.dim,
            self.p.reset,
        ));
        self.lines.push(format!("{}{mid}{}", self.p.dim, self.p.reset));

        for row in rows {
            self.lines
                .push(format_table_row(row, &widths, "", self.p.dim, self.p.reset));
        }
        self.lines.push(format!("{}{bot}{}", self.p.dim, self.p.reset));
        self
    }

    pub fn progress_bar(&mut self, label: &str, value: u64, total: u64) -> &mut Self {
        let pct = if total == 0 {
            0
        } else {
            ((value * 100) / total).min(100)
        };
        let label_w = 24usize;
        let bar_w = 34usize;
        let filled = ((pct as usize) * bar_w) / 100;
        let empty = bar_w.saturating_sub(filled);

        let lbl = pad_right(&truncate_visible(label, label_w), label_w);
        let stats = format!("{pct:>3}% ({value}/{total})");
        let bar = format!(
            "{}{}{}{}{}",
            self.p.green,
            "█".repeat(filled),
            self.p.dim,
            "░".repeat(empty),
            self.p.reset
        );
        let line = format!("{lbl}  [{bar}]  {stats}");
        self.lines.push(truncate_visible(&line, MAX_COLS));
        self
    }

    pub fn timeline_entry(
        &mut self,
        date: &str,
        wing_label: &str,
        title: &str,
        body: &str,
        note: Option<&str>,
        lore_mode: bool,
        has_next: bool,
    ) -> &mut Self {
        let accent = if lore_mode { self.p.red } else { self.p.cyan };
        let header = format!(
            "  {accent}◆{} {}{accent}{date}{}  {}[{wing_label}]{}",
            self.p.reset, self.p.bold, self.p.reset, self.p.dim, self.p.reset
        );
        self.lines.push(truncate_visible(&header, MAX_COLS));

        let content_w = MAX_COLS - 4; // "  │ " = 4 cols
        let rail = format!("  {}│{} ", self.p.dim, self.p.reset);

        for line in wrap_plain(title, content_w) {
            self.lines
                .push(format!("{rail}{}{line}{}", self.p.bold, self.p.reset));
        }
        for line in wrap_plain(body, content_w) {
            self.lines.push(format!("{rail}{line}"));
        }
        if let Some(tag) = note {
            let tag_color = if lore_mode { self.p.red } else { self.p.dim };
            for line in wrap_plain(tag, content_w) {
                self.lines
                    .push(format!("{rail}{tag_color}{line}{}", self.p.reset));
            }
        }
        if has_next {
            self.lines.push(format!("  {}│{}", self.p.dim, self.p.reset));
        }
        self
    }

    pub fn commands(&mut self, items: &[(String, String)]) -> &mut Self {
        let mut lines = Vec::new();
        for (cmd, desc) in items {
            lines.push(format!("{}$ {}{}", self.p.green, cmd, self.p.reset));
            lines.push(format!("  {}{}{}", self.p.dim, desc, self.p.reset));
        }
        self.box_section("Commandes disponibles", &lines)
    }

    pub fn footer(&mut self, text: &str) -> &mut Self {
        self.divider();
        for line in wrap_plain(text, MAX_COLS) {
            self.lines
                .push(format!("{}{}{}", self.p.dim, center_visible(&line, MAX_COLS), self.p.reset));
        }
        self
    }

    pub fn build(&self) -> String {
        let mut out = self.lines.join("\n");
        out.push('\n');
        out
    }
}

fn border_line(left: char, sep: char, right: char, widths: &[usize]) -> String {
    let mut s = String::new();
    s.push(left);
    for (i, &w) in widths.iter().enumerate() {
        if i > 0 {
            s.push(sep);
        }
        s.push_str(&"─".repeat(w + 2));
    }
    s.push(right);
    s
}

fn format_table_row(
    cells: &[String],
    widths: &[usize],
    cell_style: &str,
    border_style: &str,
    reset: &str,
) -> String {
    let mut line = String::new();
    line.push_str(border_style);
    line.push('│');
    line.push_str(reset);
    for (i, &w) in widths.iter().enumerate() {
        let raw = cells.get(i).map(|s| s.as_str()).unwrap_or("");
        let fitted = truncate_visible(raw, w);
        let pad = w.saturating_sub(visual_width(&fitted));
        line.push(' ');
        line.push_str(cell_style);
        line.push_str(&fitted);
        line.push_str(reset);
        line.push_str(&" ".repeat(pad));
        line.push(' ');
        line.push_str(border_style);
        line.push('│');
        line.push_str(reset);
    }
    line
}

/// Computes displayed column width, ignoring ANSI CSI sequences.
pub fn visual_width(s: &str) -> usize {
    let mut width = 0usize;
    let mut chars = s.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\x1b' && chars.peek() == Some(&'[') {
            chars.next();
            for next in chars.by_ref() {
                if ('@'..='~').contains(&next) {
                    break;
                }
            }
            continue;
        }
        width += char_width(c);
    }
    width
}

fn char_width(c: char) -> usize {
    let cp = c as u32;
    if cp < 0x20 || cp == 0x7F {
        return 0;
    }
    // Combining diacritical marks
    if (0x0300..=0x036F).contains(&cp)
        || (0x1AB0..=0x1AFF).contains(&cp)
        || (0x20D0..=0x20FF).contains(&cp)
        || (0xFE00..=0xFE0F).contains(&cp)
        || cp == 0x200D
    {
        return 0;
    }
    // Wide Unicode ranges (CJK & modern Emoji blocks)
    if (0x1100..=0x115F).contains(&cp)
        || (0x2E80..=0xA4CF).contains(&cp)
        || (0xAC00..=0xD7A3).contains(&cp)
        || (0xF900..=0xFAFF).contains(&cp)
        || (0xFE10..=0xFE6F).contains(&cp)
        || (0xFF00..=0xFF60).contains(&cp)
        || (0x1F300..=0x1FAFF).contains(&cp)
    {
        return 2;
    }
    1
}

pub fn truncate_visible(s: &str, max_width: usize) -> String {
    if visual_width(s) <= max_width {
        return s.to_string();
    }
    let ellipsis = if max_width >= 2 { "…" } else { "" };
    let limit = max_width.saturating_sub(visual_width(ellipsis));
    let mut out = String::new();
    let mut cur = 0usize;
    let mut chars = s.chars().peekable();
    let mut saw_ansi = false;

    while let Some(c) = chars.next() {
        if c == '\x1b' && chars.peek() == Some(&'[') {
            saw_ansi = true;
            out.push(c);
            if let Some(b) = chars.next() {
                out.push(b);
            }
            for next in chars.by_ref() {
                out.push(next);
                if ('@'..='~').contains(&next) {
                    break;
                }
            }
            continue;
        }
        let w = char_width(c);
        if cur + w > limit {
            break;
        }
        out.push(c);
        cur += w;
    }
    out.push_str(ellipsis);
    if saw_ansi {
        out.push_str("\x1b[0m");
    }
    out
}

fn center_visible(s: &str, width: usize) -> String {
    let w = visual_width(s);
    if w >= width {
        return truncate_visible(s, width);
    }
    let left = (width - w) / 2;
    let right = width - w - left;
    format!("{}{s}{}", " ".repeat(left), " ".repeat(right))
}

fn pad_right(s: &str, width: usize) -> String {
    let w = visual_width(s);
    if w >= width {
        s.to_string()
    } else {
        format!("{s}{}", " ".repeat(width - w))
    }
}

fn wrap_plain(text: &str, max_width: usize) -> Vec<String> {
    if max_width == 0 {
        return vec![String::new()];
    }
    if text.is_empty() {
        return vec![String::new()];
    }

    let mut out = Vec::new();
    let mut current = String::new();
    let mut cur_w = 0usize;

    for word in text.split_whitespace() {
        let word_w = visual_width(word);
        if cur_w == 0 {
            if word_w <= max_width {
                current.push_str(word);
                cur_w = word_w;
            } else {
                push_hard_wrapped(word, max_width, &mut out);
            }
        } else if cur_w + 1 + word_w <= max_width {
            current.push(' ');
            current.push_str(word);
            cur_w += 1 + word_w;
        } else {
            out.push(current);
            current = String::new();
            cur_w = 0;
            if word_w <= max_width {
                current.push_str(word);
                cur_w = word_w;
            } else {
                push_hard_wrapped(word, max_width, &mut out);
            }
        }
    }

    if !current.is_empty() || out.is_empty() {
        out.push(current);
    }
    out
}

fn push_hard_wrapped(word: &str, max_width: usize, out: &mut Vec<String>) {
    let mut chunk = String::new();
    let mut w = 0usize;
    for c in word.chars() {
        let cw = char_width(c);
        if w + cw > max_width && !chunk.is_empty() {
            out.push(chunk);
            chunk = String::new();
            w = 0;
        }
        chunk.push(c);
        w += cw;
    }
    if !chunk.is_empty() {
        out.push(chunk);
    }
}

/// Wraps a line that may contain ANSI escapes, preserving active color codes across wrapped lines.
fn wrap_preserving_ansi(line: &str, max_width: usize) -> Vec<String> {
    if visual_width(line) <= max_width {
        return vec![line.to_string()];
    }

    // Preserve leading ANSI prefix (common pattern: `<color>text<reset>`)
    let mut prefix = String::new();
    let mut rest = line;
    while rest.starts_with("\x1b[") {
        if let Some(end) = rest[2..].find(|c: char| ('@'..='~').contains(&c)) {
            let cut = 2 + end + 1;
            prefix.push_str(&rest[..cut]);
            rest = &rest[cut..];
        } else {
            break;
        }
    }
    let clean = strip_ansi(rest);
    let wrapped = wrap_plain(&clean, max_width);
    if prefix.is_empty() {
        wrapped
    } else {
        wrapped
            .into_iter()
            .map(|l| format!("{prefix}{l}\x1b[0m"))
            .collect()
    }
}

pub fn strip_ansi(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\x1b' && chars.peek() == Some(&'[') {
            chars.next();
            for next in chars.by_ref() {
                if ('@'..='~').contains(&next) {
                    break;
                }
            }
            continue;
        }
        out.push(c);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn visual_width_ignores_ansi() {
        assert_eq!(visual_width("\x1b[32mBonjour\x1b[0m"), 7);
        assert_eq!(visual_width("╔═══╗"), 5);
    }

    #[test]
    fn tui_components_never_exceed_80_cols() {
        let mut tui = Tui::new(true);
        tui.banner("NDI 2026", "Un tres long sous-titre de test pour verifier le wrap automatique sur 80 colonnes exactement", &["  _   _ ____ ___ ", " | \\ | |  _ \\_ _|"])
            .box_section("Section test", &[
                "Une phrase tres longue avec beaucoup de mots qui doit absolument revenir a la ligne sans jamais casser la bordure droite du cadre a 80 colonnes.".into(),
                format!("{}https://exemple-tres-long-domaine.example.org/avec/un/chemin/vraiment/tres/long/qui/depasse/largement/quatre-vingt-colonnes{}", Palette::COLOR.green, Palette::COLOR.reset),
            ])
            .table(
                &["Route", "Methode", "Description detaillee de la commande"],
                &[vec!["/frise/2006".into(), "GET".into(), "Affiche le cartel complet de la piece 2006 dans la frise".into()]],
            )
            .progress_bar("Reliques & Lepine", 7, 10)
            .alert(AlertKind::Success, "Action enregistree avec succes cote serveur et visible sur le web !")
            .footer("NDI 2026");

        let rendered = tui.build();
        for (i, line) in rendered.lines().enumerate() {
            let w = visual_width(line);
            assert!(
                w <= MAX_COLS,
                "Line {} exceeded {} cols ({}): {:?}",
                i + 1,
                MAX_COLS,
                w,
                strip_ansi(line)
            );
        }
    }
}
