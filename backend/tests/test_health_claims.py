"""Prüft, dass Kartentexte nur zugelassene gesundheitsbezogene Angaben enthalten.
Aufruf (im Ordner backend):  python -m pytest tests/test_health_claims.py -q"""
import json
from pathlib import Path

from services import health_claims as hc

RAW = json.loads((Path(__file__).parent.parent / "data" / "eu_health_claims.json").read_text(encoding="utf-8"))
OFFICIAL = {c["claim"].rstrip(". ") for c in RAW["claims"]}


def test_liste_ist_vollstaendig_geladen():
    assert len(RAW["claims"]) == 240
    assert "Vitamin D trägt zu einer normalen Funktion des Immunsystems bei" in OFFICIAL


def test_zuordnung_supplement_zu_listenstoff():
    assert hc.register_substances("Vitamin D3", "Cholecalciferol") == ["Vitamin D"]
    assert hc.register_substances("Magnesium (Bisglycinat)") == ["Magnesium"]
    assert "Vitamin K" in hc.register_substances("Vitamin D3 + K2")
    assert len(hc.register_substances("B-Vitamin-Komplex (aktiviert)")) == 8
    assert hc.register_substances("Omega-3 (EPA/DHA)")
    assert hc.register_substances("Ashwagandha (KSM-66)", "Withania somnifera") == []
    assert hc.register_substances("L-Theanin") == []
    assert hc.register_substances("Rotschimmelreis", "Monascus purpureus") == []


def test_jede_ausgewaehlte_angabe_steht_woertlich_auf_der_liste():
    for name in ["Vitamin D3", "Magnesium", "Zink", "Eisen", "Vitamin C", "Melatonin", "Kreatin", "Omega-3 (EPA/DHA)", "Vitamin B12"]:
        for goal in [None, "Besserer Schlaf", "Mehr Energie", "Immunsystem stärken", "Stimmung & Wohlbefinden", "Sport & Regeneration"]:
            for c in hc.select_claims(hc.claims_for(name), goal):
                assert c.text in OFFICIAL, (name, goal, c.text)


def test_auswahl_richtet_sich_nach_dem_ziel():
    areas = lambda name, goal: [c.area for c in hc.select_claims(hc.claims_for(name), goal)]
    assert areas("Melatonin", "Besserer Schlaf")[:2] == ["Schlaf", "Jetlag"]
    assert areas("Magnesium", "Mehr Energie")[0] == "Müdigkeit"
    assert areas("Vitamin D3", "Immunsystem stärken")[0] == "Immunsystem"
    assert "Stimmung" not in areas("Vitamin D3", "Stimmung & Wohlbefinden")   # dafür gibt es keine Angabe
    assert "Schlaf" not in areas("Magnesium", "Besserer Schlaf")              # dafür gibt es keine Angabe


def test_saetze_werden_verbunden_ohne_den_wortlaut_zu_aendern():
    text = hc.claim_sentences(hc.select_claims(hc.claims_for("Magnesium"), "Mehr Energie"))
    assert text.startswith("Magnesium trägt zur Verringerung von Müdigkeit und Ermüdung")
    assert text.endswith(" bei.") and text.count("Magnesium") == 1


FALSCH = [
    "Mehrere große Meta-Analysen zeigen: Ausreichende Spiegel reduzieren Infektanfälligkeit messbar und unterstützen Stimmung.",
    "Mehrere RCTs belegen: Bei Menschen mit niedrigem Spiegel verbessert sich Schlafqualität messbar.",
    "Ashwagandha senkt den Cortisolspiegel über die HPA-Achse.",
    "Im Winter haben 70% der Deutschen zu wenig Vitamin D.",
    "Hilft bei Erkältungen und stärkt die Abwehrkräfte.",
    "Dein Mangel ist garantiert bei wenig Sonne.",
    "Wirkt entzündungshemmend.",
    "Bei Hashimoto: Studien zeigen Zusammenhang mit niedrigeren TPO-Antikörperwerten.",
    "Moderat aktive Frauen haben erhöhten Zinkbedarf für Immunfunktion und Hormonstoffwechsel.",
    "Diese spezielle Magnesiumform durchdringt die Blut-Hirn-Schranke besser.",
    "Melatonin ist das körpereigene Schlafhormon.",
]
ERLAUBT = [
    "Im Winter bildet die Haut kaum Vitamin D – bei wenig Sonne und viel Zeit drinnen ist die Versorgung oft knapp.",
    "Bei wenig Fisch auf dem Speiseplan ist die Zufuhr von EPA und DHA meist niedrig.",
    "Wer regelmäßig trainiert und viel um die Ohren hat, sollte seine Magnesiumzufuhr im Blick haben.",
    "Ashwagandha ist ein Extrakt aus der Wurzel der Schlafbeere.",
]


def test_wirkaussagen_werden_erkannt():
    for s in FALSCH:
        assert hc.violates(s), s
        assert hc.sanitize(s) == ""
    for s in ERLAUBT:
        assert not hc.violates(s), s


def test_karte_fuer_listenstoff():
    t = hc.build_card_texts("Vitamin D3", "Cholecalciferol", [], ERLAUBT[0] + " " + FALSCH[0], FALSCH[1], "Basis-Supplementierung")
    assert t.pitch.startswith(ERLAUBT[0])
    assert "Infekt" not in t.pitch and "Stimmung" not in t.pitch and "Meta" not in t.pitch
    assert "Vitamin D trägt zu einer normalen Funktion des Immunsystems" in t.pitch
    assert t.evidence_reason == hc.LISTED_REASON
    assert t.categories and "Stimmung" not in t.categories
    assert not hc.violates(t.pitch.split("Vitamin D trägt")[0])


def test_karte_fuer_stoff_ohne_zugelassene_angabe():
    t = hc.build_card_texts("Ashwagandha", "Withania somnifera", [], FALSCH[2] + " " + ERLAUBT[3], FALSCH[1], "Besserer Schlaf")
    assert t.pitch == ERLAUBT[3] + " Für Ashwagandha ist in der EU keine gesundheitsbezogene Angabe zugelassen."
    assert t.categories == [] and "Cortisol" not in t.pitch


def test_karte_ohne_brauchbare_einordnung_bekommt_neutralen_satz():
    t = hc.build_card_texts("Magnesium", None, [], FALSCH[1], None, "Besserer Schlaf")
    assert t.pitch.startswith("Steht in der Auswahl zu deinem Ziel „Besserer Schlaf“.")
    assert "Schlafqualität" not in t.pitch


def test_einnahmehinweise():
    assert hc.sanitize_hint("Mit leichter Mahlzeit bei Magen-Empfindlichkeit; fördert Schlaf") == "Mit leichter Mahlzeit bei Magen-Empfindlichkeit"
    assert hc.sanitize_hint("Fettlöslich — immer mit Öl/Butter/Fisch einnehmen für beste Absorption")
    assert hc.sanitize_hint("Beruhigt und entspannt vor dem Schlafen") is None
    assert hc.sanitize_hint("Retardform für durchgehenden Schlaf, Schnellfreisetzung zum Einschlafen") is None
    assert hc.sanitize_hint("Morgens aktivierend; mit Mahlzeit für bessere Verträglichkeit") == "mit Mahlzeit für bessere Verträglichkeit"
    assert hc.sanitize_hint("Abends vor dem Schlafen") == "Abends vor dem Schlafen"
    assert hc.violates("Malat-Form speziell für Energieproduktion in Mitochondrien relevant.")


def test_erklaertext():
    from services.claude_service import finalize_explanation
    raw = ("Vitamin D ist eigentlich ein Hormon, das deine Haut bei Sonnenlicht selbst herstellt. "
           "Es hilft deinem Körper, Kalzium aus der Nahrung aufzunehmen — wichtig für Knochen.")
    out = finalize_explanation(raw, "Vitamin D3", "Cholecalciferol")
    assert "hilft" not in out and "In der EU zugelassene Angaben: Vitamin D trägt" in out
    assert finalize_explanation(out, "Vitamin D3", "Cholecalciferol") == out          # mehrfach anwendbar
    assert finalize_explanation("Senkt Cortisol.", "Ashwagandha").strip() == "Für Ashwagandha ist in der EU keine gesundheitsbezogene Angabe zugelassen."


def test_produkt_und_lebensmittel_hinweise():
    from routers.recommendations import _clean_notes
    out = _clean_notes([{"label": "A", "note": "Hochdosiert, vegan"}, {"label": "B", "note": "Stärkt das Immunsystem"},
                        {"food": "Lachs", "note": "100g ≈ 600 IE Vitamin D"}])
    assert [o["note"] for o in out] == ["Hochdosiert, vegan", None, "100g ≈ 600 IE Vitamin D"]
