use std::collections::{BTreeMap, BTreeSet};

use laravel::time::{Timestamp, civil::Date};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::{Attempt, vocabulary};

pub(crate) mod store;

const MILESTONES: &[(&str, &[usize])] = &[
    ("sessions", &[1, 10, 50, 100, 250, 500, 1000]),
    ("lessons", &[1, 3, 5, 10, 25, 50]),
    ("streak", &[3, 7, 14, 30, 60, 100]),
    ("words", &[10, 50, 100, 250, 500, 600]),
    ("tests", &[1, 5, 10, 25, 50, 100]),
    ("perfect", &[1, 3, 5, 10, 25, 50]),
    ("days", &[7, 30, 60, 100, 180, 365]),
];

pub(crate) fn activity_day(at: Timestamp) -> Date {
    at.in_tz("Asia/Ho_Chi_Minh").expect("valid activity timezone").date()
}

pub(super) struct Event {
    day: Date,
    lesson: String,
    test: Option<(String, bool)>,
    flashcard: bool,
    answers: Vec<(i32, bool)>,
}

impl Event {
    pub(super) fn from_attempt(attempt: &Attempt<'_>, result: &Value, at: Timestamp) -> laravel::Result<Self> {
        let invalid = || {
            laravel::Error::msg(format!(
                "Invalid learning result for {} / {}",
                attempt.source, attempt.id
            ))
        };
        let scope = attempt.scope;
        let total = result["total"].as_u64().ok_or_else(invalid)?;
        let mode = attempt.request["mode"].as_str().or_else(|| result["mode"].as_str());
        let mut answers = Vec::new();
        let (lesson, key, full) = match attempt.source {
            "vocabulary" => {
                if !matches!(mode, Some("flashcard" | "writing" | "test")) {
                    return Err(invalid());
                }
                for answer in result["results"].as_array().ok_or_else(invalid)? {
                    let id = answer["wordId"]
                        .as_i64()
                        .and_then(|v| i32::try_from(v).ok())
                        .ok_or_else(invalid)?;
                    answers.push((id, answer["correct"].as_bool().ok_or_else(invalid)?));
                }
                if answers.is_empty() {
                    return Err(invalid());
                }
                let full = if mode != Some("test") || attempt.retry_of.is_some() {
                    false
                } else if let Some(flag) = result.get("fullTest").filter(|flag| !flag.is_null()) {
                    flag.as_bool().ok_or_else(invalid)?
                } else {
                    let families =
                        attempt.request["includeWordFamilies"] == true || result["includeWordFamilies"] == true;
                    let size = vocabulary::lesson_test_size(scope, families)
                        .map_err(|error| laravel::Error::msg(format!("{}: {error}", invalid())))?;
                    total as usize == size
                };
                (scope, format!("vocab:{scope}"), full)
            }
            "essential" => {
                let lesson = scope
                    .get(..12)
                    .filter(|s| s.starts_with("essential-") && s[10..].bytes().all(|c| c.is_ascii_digit()))
                    .unwrap_or(scope);
                (lesson, format!("exercise:{scope}"), attempt.retry_of.is_none())
            }
            _ => return Err(invalid()),
        };
        let test = if full {
            let score = result["score"].as_u64().filter(|&n| n <= total).ok_or_else(invalid)?;
            Some((key, total > 0 && score == total))
        } else {
            None
        };
        Ok(Self {
            day: activity_day(at),
            lesson: lesson.to_owned(),
            test,
            flashcard: mode == Some("flashcard"),
            answers,
        })
    }
}

type Awards = BTreeMap<String, Date>;

#[derive(Default, Serialize, Deserialize, PartialEq)]
pub(crate) struct State {
    pub(super) sessions: usize,
    lessons: BTreeSet<String>,
    tests: usize,
    perfect: BTreeSet<String>,
    runs: BTreeMap<String, u8>,
    mastered: BTreeSet<String>,
    days: BTreeSet<Date>,
    awards: Awards,
}

#[derive(Serialize)]
struct Counts {
    sessions: usize,
    lessons: usize,
    streak: usize,
    words: usize,
    tests: usize,
    perfect: usize,
    days: usize,
}

#[derive(Serialize)]
struct Collection {
    counts: Counts,
    awards: Awards,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AchievementsData {
    today: Date,
    days: Vec<Date>,
    current: usize,
    longest: usize,
    active_days: usize,
    total_sessions: usize,
    collection: Collection,
}

fn award(awards: &mut Awards, category: &str, count: usize, day: Date) {
    let (_, thresholds) = MILESTONES
        .iter()
        .find(|(key, _)| *key == category)
        .expect("known category");
    if thresholds.contains(&count) {
        awards
            .entry(format!("{category}:{count}"))
            .and_modify(|date| *date = (*date).min(day))
            .or_insert(day);
    }
}

impl State {
    pub(super) fn apply(&mut self, event: Event) {
        let day = event.day;
        self.sessions += 1;
        award(&mut self.awards, "sessions", self.sessions, day);
        if let Some((key, perfect)) = event.test {
            self.tests += 1;
            award(&mut self.awards, "tests", self.tests, day);
            if perfect && self.perfect.insert(key) {
                award(&mut self.awards, "perfect", self.perfect.len(), day);
            }
        }
        for (id, correct) in event.answers {
            let key = format!("{}:{id}", event.lesson);
            if self.mastered.contains(&key) {
                continue;
            }
            if !correct {
                self.runs.remove(&key);
                continue;
            }
            let run = self.runs.entry(key.clone()).or_default();
            *run += 1;
            if event.flashcard || *run >= 3 {
                self.runs.remove(&key);
                self.mastered.insert(key);
                award(&mut self.awards, "words", self.mastered.len(), day);
            }
        }
        if self.lessons.insert(event.lesson) {
            award(&mut self.awards, "lessons", self.lessons.len(), day);
        }
        self.record_day(day);
    }

    fn record_day(&mut self, day: Date) {
        if self.days.insert(day) {
            award(&mut self.awards, "days", self.days.len(), day);
            let mut run = 1;
            let mut next = day;
            for &prior in self.days.range(..day).rev() {
                if prior.tomorrow().ok() != Some(next) {
                    break;
                }
                next = prior;
                run += 1;
            }
            award(&mut self.awards, "streak", run, day);
        }
    }

    pub(super) fn bonus_half_percent(&self) -> u32 {
        MILESTONES
            .iter()
            .map(|(category, values)| {
                values
                    .iter()
                    .enumerate()
                    .filter(|(_, value)| self.awards.contains_key(&format!("{category}:{value}")))
                    .map(|(i, _)| i as u32 + 1)
                    .sum::<u32>()
            })
            .sum()
    }

    pub(crate) fn summary(&self, today: Date) -> AchievementsData {
        let days: Vec<_> = self.days.range(..=today).copied().collect();
        let mut current = 0;
        let mut longest = 0;
        let mut next = None;
        for &day in &days {
            current = if Some(day) == next { current + 1 } else { 1 };
            longest = longest.max(current);
            next = day.tomorrow().ok();
        }
        if days.last() != Some(&today) && next != Some(today) {
            current = 0
        }
        let counts = Counts {
            sessions: self.sessions,
            lessons: self.lessons.len(),
            streak: longest,
            words: self.mastered.len(),
            tests: self.tests,
            perfect: self.perfect.len(),
            days: days.len(),
        };
        AchievementsData {
            today,
            active_days: days.len(),
            days,
            current,
            longest,
            total_sessions: self.sessions,
            collection: Collection {
                counts,
                awards: self.awards.clone(),
            },
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Reward {
    pub exp: i32,
    version: &'static str,
    base_exp: i32,
    badge_bonus_percent: f64,
    bonus_exp: i32,
}

pub(super) fn reward_with_badges(base_exp: i32, half_percent: u32) -> laravel::Result<Reward> {
    let bonus_exp = i32::try_from(i64::from(base_exp) * i64::from(half_percent) / 200)?;
    let exp = base_exp
        .checked_add(bonus_exp)
        .ok_or_else(|| laravel::Error::msg("Achievement EXP overflow"))?;
    Ok(Reward {
        exp,
        version: "toeic-learning-badges-v2",
        base_exp,
        badge_bonus_percent: f64::from(half_percent) / 2.0,
        bonus_exp,
    })
}

#[cfg(test)]
mod tests;
