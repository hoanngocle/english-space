use std::sync::LazyLock;

use serde_json::{Value, json};

static ESSENTIAL: LazyLock<Vec<Value>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/essential/book.json")).expect("valid Essential catalog")
});
static GRAMMAR: LazyLock<Vec<Value>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/grammar/book.json")).expect("valid grammar catalog")
});
static ETS: LazyLock<Vec<Value>> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../database/content/ets-2024/tests.json")).expect("valid ETS catalog")
});
static LESSONS: LazyLock<Vec<Value>> = LazyLock::new(|| {
    let mut lessons: Vec<Value> = serde_json::from_str(include_str!("../database/content/vocabulary/lessons.json"))
        .expect("valid vocabulary catalog");
    let examples: Value = serde_json::from_str(include_str!("../database/content/vocabulary/examples.json"))
        .expect("valid vocabulary examples");
    for lesson in &mut lessons {
        let slug = lesson["slug"].as_str().unwrap().to_owned();
        for word in lesson["words"].as_array_mut().unwrap() {
            let id = word["id"].to_string();
            if let Some(example) = examples.get(&slug).and_then(|entry| entry.get(&id)) {
                word["example"] = example.clone();
            }
        }
    }
    for source in ESSENTIAL.iter() {
        let mut lesson = source.clone();
        let families: Vec<Value> = source["sections"]["families"]["units"]
            .as_array()
            .unwrap()
            .iter()
            .flat_map(|unit| unit["wordFamilies"].as_array().into_iter().flatten().cloned())
            .collect();
        lesson.as_object_mut().unwrap().remove("sections");
        lesson["wordFamilies"] = json!(families);
        lessons.push(lesson);
    }
    lessons
});

pub fn lesson(slug: &str) -> Option<Value> {
    LESSONS.iter().find(|lesson| lesson["slug"] == slug).cloned()
}

pub fn lesson_summaries() -> Vec<Value> {
    LESSONS
        .iter()
        .map(|lesson| {
            let words = lesson["words"].as_array().unwrap();
            let source_title = lesson["sourceTitle"].as_str().unwrap_or_default();
            let label = if lesson["source"] == "essential" {
                "Essential Word".to_owned()
            } else if let Some(position) = source_title.find("BTVN ") {
                source_title[position..]
                    .split_whitespace()
                    .take(2)
                    .collect::<Vec<_>>()
                    .join(" ")
            } else {
                String::new()
            };
            json!({
                "slug": lesson["slug"], "number": lesson["number"], "title": lesson["title"],
                "source": lesson["source"], "group": lesson["group"], "groupTitle": lesson["groupTitle"],
                "sourceLabel": label, "count": words.len(),
                "preview": words.iter().take(3).map(|word| word["spokenText"].clone()).collect::<Vec<_>>(),
                "searchText": words.iter().map(|word| format!("{} {}", word["term"].as_str().unwrap_or_default(), word["meaning"].as_str().unwrap_or_default())).collect::<Vec<_>>().join(" ")
            })
        })
        .collect()
}

fn public_unit(unit: &Value) -> Value {
    let mut public = unit.clone();
    public.as_object_mut().unwrap().remove("passageTranslation");
    public["questions"] = json!(
        unit["questions"]
            .as_array()
            .unwrap()
            .iter()
            .map(|question| {
                let mut fields = serde_json::Map::new();
                for key in ["id", "label", "choices", "prompt", "choiceTexts"] {
                    if let Some(value) = question.get(key) {
                        fields.insert(key.to_owned(), value.clone());
                    }
                }
                Value::Object(fields)
            })
            .collect::<Vec<_>>()
    );
    public
}

pub fn sections(slug: &str) -> Option<Value> {
    let lesson = ESSENTIAL.iter().find(|lesson| lesson["slug"] == slug)?;
    let sections = lesson["sections"].as_object().unwrap();
    Some(Value::Object(sections.iter().map(|(key, section)| {
        (key.clone(), json!({ "title": section["title"], "units": section["units"].as_array().unwrap().iter().map(public_unit).collect::<Vec<_>>() }))
    }).collect()))
}

pub(crate) fn listening_parts(id: &str) -> Option<&'static [Value]> {
    let slug = id.strip_suffix("-listening")?;
    let lesson = ESSENTIAL.iter().find(|lesson| lesson["slug"] == slug)?;
    let parts = lesson["sections"]["listening"]["units"].as_array()?;
    (parts.len() == 4 && parts.iter().all(|part| part["questions"].as_array().is_some_and(|q| !q.is_empty())))
        .then_some(parts.as_slice())
}

pub(crate) fn essential_unit(id: &str) -> Option<&'static Value> {
    ESSENTIAL
        .iter()
        .flat_map(|lesson| lesson["sections"].as_object().into_iter().flatten())
        .flat_map(|(_, section)| section["units"].as_array().into_iter().flatten())
        .find(|unit| {
            unit["id"] == id
                && unit["questions"]
                    .as_array()
                    .is_some_and(|questions| !questions.is_empty())
        })
}

fn question_count(lesson: &Value) -> usize {
    lesson["exercises"]
        .as_array()
        .unwrap()
        .iter()
        .map(|unit| unit["questions"].as_array().unwrap().len())
        .sum()
}

pub fn grammar_categories() -> Vec<Value> {
    GRAMMAR
        .iter()
        .map(|category| {
            json!({
                "slug": category["slug"], "title": category["title"], "description": category["description"],
                "lessons": category["lessons"].as_array().unwrap().iter().map(|lesson| json!({
                    "slug": lesson["slug"], "title": lesson["title"], "questionCount": question_count(lesson)
                })).collect::<Vec<_>>()
            })
        })
        .collect()
}

pub fn grammar_lesson(category: &str, slug: &str) -> Option<Value> {
    let category = GRAMMAR.iter().find(|item| item["slug"] == category)?;
    let full_slug = format!("{}-{slug}", category["slug"].as_str()?);
    let mut lesson = category["lessons"]
        .as_array()?
        .iter()
        .find(|lesson| lesson["slug"] == full_slug)?
        .clone();
    lesson["exercises"] = json!(
        lesson["exercises"]
            .as_array()?
            .iter()
            .map(public_unit)
            .collect::<Vec<_>>()
    );
    Some(lesson)
}

pub fn ets_summaries() -> Vec<Value> {
    ETS.iter().map(|test| {
        let parts: Vec<Value> = test["parts"].as_array().unwrap().iter().map(|part| json!({
            "number": part["number"], "title": part["title"],
            "total": part["groups"].as_array().unwrap().iter().map(|group| group["questions"].as_array().unwrap().len()).sum::<usize>()
        })).collect();
        json!({ "id": test["id"], "title": test["title"], "total": parts.iter().map(|part| part["total"].as_u64().unwrap()).sum::<u64>(), "parts": parts })
    }).collect()
}

pub fn ets_test(id: u64) -> Option<Value> {
    let test = ETS.iter().find(|test| test["id"] == id)?;
    Some(json!({
        "id": test["id"], "title": test["title"], "audioSrc": test["audioSrc"],
        "parts": test["parts"].as_array()?.iter().map(|part| {
            let mut public = json!({ "number": part["number"], "title": part["title"],
                "groups": part["groups"].as_array().unwrap().iter().map(|group| json!({
                    "id": group["id"], "blocks": group["blocks"],
                    "questions": group["questions"].as_array().unwrap().iter().map(|question| json!({
                        "number": question["number"],
                        "prompt": if part["number"].as_u64().unwrap() <= 2 { json!("") } else { question["prompt"].clone() },
                        "choices": question["choices"].as_array().unwrap().iter().map(|choice| json!({
                            "label": choice["label"], "text": if part["number"].as_u64().unwrap() <= 2 { json!("") } else { choice["text"].clone() }
                        })).collect::<Vec<_>>()
                    })).collect::<Vec<_>>()
                })).collect::<Vec<_>>()
            });
            if let Some(audio) = part.get("audio") { public["audio"] = audio.clone(); }
            public
        }).collect::<Vec<_>>()
    }))
}
