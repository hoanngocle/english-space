use app::content;

#[test]
fn catalog_keeps_original_ids_counts_and_examples() {
    let lessons = content::lesson_summaries();
    assert_eq!(lessons.len(), 74);
    let ordinary = content::lesson("lesson-1").unwrap();
    assert!(ordinary["words"][0]["example"].is_object());
    assert!(content::lesson("missing").is_none());
    let essential = content::lesson("essential-01").unwrap();
    assert_eq!(essential["words"].as_array().unwrap().len(), 12);
    assert_eq!(essential["source"], "essential");
}

#[test]
fn book_sections_never_send_solutions_to_the_browser() {
    let sections = content::sections("essential-01").unwrap();
    for section in sections.as_object().unwrap().values() {
        for unit in section["units"].as_array().unwrap() {
            assert!(unit.get("passageTranslation").is_none());
            for question in unit["questions"].as_array().unwrap() {
                assert!(question.get("answer").is_none());
                assert!(question.get("explanation").is_none());
                assert!(question.get("sourceNote").is_none());
            }
        }
    }
    assert!(sections["families"]["units"][0]["wordFamilies"].is_array());
    assert!(sections["listening"]["units"][0]["audioSrc"].is_string());
}

#[test]
fn grammar_and_ets_public_data_retain_the_full_catalog_without_answers() {
    let categories = content::grammar_categories();
    assert_eq!(categories.len(), 9);
    assert_eq!(
        categories
            .iter()
            .map(|c| c["lessons"].as_array().unwrap().len())
            .sum::<usize>(),
        87
    );
    let lesson = content::grammar_lesson("listening-part-2", "tong-quan").unwrap();
    assert!(lesson["blocks"].is_array());
    for unit in lesson["exercises"].as_array().unwrap() {
        assert!(unit["questions"][0].get("answer").is_none());
    }
    assert_eq!(content::ets_summaries().len(), 10);
    let test = content::ets_test(1).unwrap();
    let parts = test["parts"].as_array().unwrap();
    assert_eq!(parts.len(), 7);
    assert_eq!(
        parts
            .iter()
            .flat_map(|p| p["groups"].as_array().unwrap())
            .map(|g| g["questions"].as_array().unwrap().len())
            .sum::<usize>(),
        200
    );
    for part in parts {
        for group in part["groups"].as_array().unwrap() {
            assert!(group.get("transcript").is_none());
            for question in group["questions"].as_array().unwrap() {
                assert!(question.get("answer").is_none());
                if part["number"].as_u64().unwrap() <= 2 {
                    assert_eq!(question["prompt"], "");
                }
            }
        }
    }
    assert!(content::ets_test(11).is_none());
}
