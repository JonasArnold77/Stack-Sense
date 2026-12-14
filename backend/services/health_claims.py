"""Gesundheitsbezogene Angaben — nur was auf der EU-Liste steht.

Rechtlicher Rahmen: Verordnung (EG) Nr. 1924/2006 (Health-Claims-Verordnung). Aussagen über die
Wirkung eines Nährstoffs auf Körperfunktionen sind nur zulässig, wenn sie auf der Liste der
Verordnung (EU) Nr. 432/2012 stehen; Aussagen über das Verhüten, Behandeln oder Heilen von
Krankheiten sind für Lebensmittel generell unzulässig.

Deshalb gilt in dieser App ein einfaches Prinzip:

* Wirkaussagen schreibt NIE das Sprachmodell. Sie werden hier aus `data/eu_health_claims.json`
  (amtlicher deutscher Wortlaut der Liste) zusammengesetzt — `claims_for()` / `select_claims()`.
* Alles, was das Sprachmodell frei formuliert (Einordnung zum Profil, Einnahmehinweise,
  Erklärtexte), läuft durch `sanitize()`. Sätze mit Wirk-, Heil- oder Krankheitsbezug fallen weg.
* Für Stoffe ohne zugelassene Angabe (z. B. Pflanzenextrakte) steht das offen auf der Karte.

Hinweis: Die Liste nennt zu jeder Angabe Verwendungsbedingungen (z. B. Mindestmenge im Produkt).
Ob ein konkretes Produkt sie erfüllt, kann diese App nicht prüfen; die Bedingungen stehen in der
Datendatei und gehören bei einer Shop-Anbindung an das jeweilige Produkt.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

_DATA_PATH = Path(__file__).parent.parent / "data" / "eu_health_claims.json"

# Angaben, die laut Liste zwar existieren, aber nicht (mehr) verwendbar sind:
# Rotschimmelreis/Monacolin K — die Angabe setzt 10 mg Monacolin K voraus, seit der
# Verordnung (EU) 2022/860 sind höchstens 3 mg je Tagesportion erlaubt.
_UNUSABLE_SUBSTANCES = {"Monascus purpureus (Rotschimmelreis)"}

NO_CLAIM_SENTENCE = "Für {name} ist in der EU keine gesundheitsbezogene Angabe zugelassen."
LISTED_REASON = "In der EU zugelassene gesundheitsbezogene Angabe (Verordnung (EU) Nr. 432/2012)."
SOURCE_LABEL = "Verordnung (EU) Nr. 432/2012"


@dataclass(frozen=True)
class Claim:
    id: str
    substance: str
    text: str          # amtlicher Wortlaut, ohne Schlusspunkt
    conditions: str
    area: str          # Kurzbegriff für den Chip auf der Karte, z. B. "Immunsystem"


# Bereich je Angabe — aus dem Wortlaut abgeleitet. Reihenfolge = Priorität.
_AREA_RULES: list[tuple[str, str]] = [
    ("Müdigkeit", r"müdigkeit"),
    ("Immunsystem", r"immunsystem"),
    ("Schlaf", r"einschlafzeit"),
    ("Jetlag", r"jetlag"),
    ("Energie", r"energiestoffwechsel"),
    ("Nervensystem", r"nervensystem"),
    ("Psyche", r"psychisch"),
    ("Gehirn", r"gehirn|kognitiv|geistige"),
    ("Sehkraft", r"sehkraft"),
    ("Knochen", r"knochen"),
    ("Zähne", r"zähne|zahn"),
    ("Leistung", r"körperliche leistung|ausdauerleistung|krafttraining"),
    ("Muskeln", r"muskel"),
    ("Herz", r"herz"),
    ("Blutdruck", r"blutdruck"),
    ("Blutfette", r"cholesterin|triglycerid"),
    ("Blutzucker", r"blutzucker|glucose"),
    ("Blut", r"blutbildung|rote[rn]? blutkörperchen|hämoglobin|blutgerinnung|blutgefäße|eisenstoffwechsel|eisenaufnahme"),
    ("Haut", r"haut"),
    ("Haare", r"haar"),
    ("Nägel", r"nägel"),
    ("Zellschutz", r"oxidativ"),
    ("Schilddrüse", r"schilddrüse"),
    ("Hormone", r"hormon|testosteron"),
    ("Fruchtbarkeit", r"fruchtbarkeit|spermabildung|reproduktion"),
    ("Schwangerschaft", r"schwangerschaft|mütterlich"),
    ("Verdauung", r"verdauung|darm|stuhl|blähung|lactose"),
    ("Stoffwechsel", r"stoffwechsel|synthese|verwertung"),
]


def _area_of(text: str) -> str:
    low = text.lower()
    for area, pattern in _AREA_RULES:
        if re.search(pattern, low):
            return area
    return "Körperfunktion"


@lru_cache(maxsize=1)
def _load() -> tuple[list[Claim], dict[str, list[Claim]]]:
    raw = json.loads(_DATA_PATH.read_text(encoding="utf-8"))
    claims = [
        Claim(c["id"], c["substance"], c["claim"].rstrip(". "), c.get("conditions", ""), _area_of(c["claim"]))
        for c in raw["claims"] if c["substance"] not in _UNUSABLE_SUBSTANCES
    ]
    by_substance: dict[str, list[Claim]] = {}
    for c in claims:
        by_substance.setdefault(c.substance, []).append(c)
    return claims, by_substance


# Supplement-Bezeichnung → Stoff(e) der EU-Liste. Muster laufen über Name, Wirkstoffname und
# enthaltene Wirkstoffe (alles klein geschrieben).
_B_GROUP = ["Thiamin", "Riboflavin (Vitamin B2)", "Niacin", "Pantothensäure", "Vitamin B6", "Biotin", "Folat", "Vitamin B12"]
_ALIASES: list[tuple[str, list[str]]] = [
    (r"vitamin\s*d|cholecalciferol|\bd3\b", ["Vitamin D"]),
    (r"vitamin\s*c\b|ascorbin", ["Vitamin C"]),
    (r"vitamin\s*a\b|retinol", ["Vitamin A"]),
    (r"vitamin\s*e\b|tocopherol", ["Vitamin E"]),
    (r"vitamin\s*k|\bk2\b|menachinon|mk-?7", ["Vitamin K"]),
    (r"b-?\s?komplex|b-vitamin", _B_GROUP),
    (r"\bb\s?12\b|cobalamin", ["Vitamin B12"]),
    (r"\bb\s?6\b|pyridox", ["Vitamin B6"]),
    (r"\bb\s?1\b|thiamin", ["Thiamin"]),
    (r"\bb\s?2\b|riboflavin", ["Riboflavin (Vitamin B2)"]),
    (r"\bb\s?3\b|niacin", ["Niacin"]),
    (r"\bb\s?5\b|pantothen", ["Pantothensäure"]),
    (r"\bb\s?7\b|biotin", ["Biotin"]),
    (r"\bb\s?9\b|fols[äa]ure|folat|folsaeure", ["Folat"]),
    (r"magnesium", ["Magnesium"]),
    (r"\bzink|\bzinc", ["Zink"]),
    (r"\beisen\b|\biron\b", ["Eisen"]),
    (r"\bselen", ["Selen"]),
    (r"\bjod\b|\biod\b|jodid", ["Jod"]),
    (r"calcium|kalzium", ["Calcium"]),
    (r"\bkalium", ["Kalium"]),
    (r"\bchrom\b|chrompicolinat", ["Chrom"]),
    (r"\bkupfer", ["Kupfer"]),
    (r"\bmangan\b", ["Mangan"]),
    (r"molybd[äa]n", ["Molybdän"]),
    (r"\bcholin\b", ["Cholin"]),
    (r"\bbetain\b", ["Betain"]),
    (r"\bkreatin|\bcreatin", ["Kreatin"]),
    (r"melatonin", ["Melatonin"]),
    (r"omega-?\s?3|\bepa\b|\bdha\b|fisch[öo]l|algen[öo]l", [
        "Eicosapentaensäure und Docosahexaensäure (EPA/DHA)", "Docosahexaensäure (DHA)",
        "Docosahexaensäure und Eicosapentaensäure (DHA/EPA)"]),
    (r"alpha-?linolen|lein[öo]l|\bala\b", ["Alpha-Linolensäure (ALA)"]),
    (r"glucomannan|konjak", ["Glucomannan (Konjak Mannan)"]),
    (r"\blactase|\blaktase", ["Lactase"]),
    (r"\bprotein|\bwhey|eiwei[ßs]pulver", ["Proteine"]),
    (r"kakaoflavanol", ["Kakaoflavanole"]),
    (r"beta-?glucan", ["Beta-Glucane"]),
    (r"chitosan", ["Chitosan"]),
    (r"aktivkohle", ["Aktivkohle"]),
    (r"phytosterin|pflanzensterin", ["Phytosterine und Phytostanole"]),
]


def register_substances(name: str, substance_name: str | None = None, ingredients: list[str] | None = None) -> list[str]:
    """Welche Stoffe der EU-Liste stecken in diesem Supplement?"""
    hay = " | ".join([name or "", substance_name or "", *(ingredients or [])]).lower()
    _, by_substance = _load()
    found: list[str] = []
    for pattern, substances in _ALIASES:
        if re.search(pattern, hay):
            for s in substances:
                if s in by_substance and s not in found:
                    found.append(s)
    return found


def claims_for(name: str, substance_name: str | None = None, ingredients: list[str] | None = None) -> list[Claim]:
    """Alle zugelassenen Angaben, die für dieses Supplement in Frage kommen."""
    _, by_substance = _load()
    return [c for s in register_substances(name, substance_name, ingredients) for c in by_substance[s]]


# Ziel der Nutzerin → Bereiche, die dazu am ehesten passen (nur zur Auswahl aus den ZUGELASSENEN
# Angaben; es entsteht dadurch keine neue Aussage).
_GOAL_AREAS: list[tuple[str, list[str]]] = [
    (r"schlaf|jetlag|reise", ["Schlaf", "Jetlag", "Müdigkeit", "Nervensystem", "Psyche"]),
    (r"energie|müd|erschöpf|antrieb", ["Müdigkeit", "Energie", "Blut"]),
    (r"fokus|konzentr|prüfung|lern|kogni", ["Gehirn", "Nervensystem", "Psyche", "Müdigkeit"]),
    (r"immun|erkält|abwehr", ["Immunsystem", "Zellschutz"]),
    (r"stimmung|wohlbefinden|stress|psych", ["Psyche", "Nervensystem", "Müdigkeit"]),
    (r"sport|regener|muskel|marathon|wettkampf|training|kraft", ["Muskeln", "Leistung", "Energie", "Müdigkeit"]),
    (r"knochen|gelenk", ["Knochen", "Muskeln"]),
    (r"herz|kreislauf", ["Herz", "Blutdruck", "Blutfette"]),
    (r"haut|haar|nägel|nagel", ["Haut", "Haare", "Nägel"]),
    (r"verdau|darm", ["Verdauung"]),
    (r"hormon|zyklus|schilddrüse|kinderwunsch|schwanger", ["Hormone", "Schilddrüse", "Fruchtbarkeit", "Schwangerschaft"]),
]
_DEFAULT_AREAS = ["Immunsystem", "Müdigkeit", "Energie", "Nervensystem", "Knochen", "Muskeln", "Herz", "Psyche",
                  "Gehirn", "Zellschutz", "Blut", "Sehkraft", "Haut", "Schilddrüse", "Hormone", "Leistung", "Schlaf"]


def select_claims(claims: list[Claim], goal: str | None, limit: int = 3) -> list[Claim]:
    """Wählt bis zu `limit` zugelassene Angaben aus, bevorzugt die zum Ziel passenden Bereiche.
    Je Bereich höchstens eine Angabe, Reihenfolge stabil (gleiche Eingabe → gleiche Auswahl)."""
    if not claims:
        return []
    wanted: list[str] = []
    for pattern, areas in _GOAL_AREAS:
        if goal and re.search(pattern, goal.lower()):
            wanted += [a for a in areas if a not in wanted]
    order = wanted + [a for a in _DEFAULT_AREAS if a not in wanted]
    rank = {a: i for i, a in enumerate(order)}
    picked: list[Claim] = []
    for c in sorted(claims, key=lambda c: rank.get(c.area, len(order))):
        if c.area in {p.area for p in picked}:
            continue
        picked.append(c)
        if len(picked) == limit:
            break
    return picked


_CONTRIB = re.compile(r"^(?P<subj>.+?) (?P<verb>trägt|tragen) (?P<obj>.+) bei$")


def claim_sentences(claims: list[Claim]) -> str:
    """Formuliert die Angaben als Fließtext. Mehrere „X trägt zu … bei“ desselben Stoffs werden zu
    einem Satz verbunden („X trägt zu A, zu B und zu C bei.“); der Wortlaut der einzelnen Angabe
    bleibt dabei erhalten."""
    groups: dict[tuple[str, str], list[str]] = {}
    singles: list[str] = []
    order: list[tuple[str, str] | str] = []
    for c in claims:
        m = _CONTRIB.match(c.text)
        if m:
            key = (m["subj"], m["verb"])
            if key not in groups:
                groups[key] = []
                order.append(key)
            groups[key].append(m["obj"])
        else:
            singles.append(c.text)
            order.append(c.text)
    out: list[str] = []
    for item in order:
        if isinstance(item, tuple):
            objs = groups[item]
            joined = objs[0] if len(objs) == 1 else ", ".join(objs[:-1]) + " und " + objs[-1]
            out.append(f"{item[0]} {item[1]} {joined} bei.")
        else:
            out.append(item + ".")
    return " ".join(out)


# ---------------------------------------------------------------------------
# Prüfung frei formulierter Texte
# ---------------------------------------------------------------------------
# „für durchgehenden Schlaf“, „zum Einschlafen“ — Zeitangaben wie „abends vor dem Schlafen“ bleiben erlaubt.
_SLEEP_PROMISE = (r"für\s+(einen\s+)?(durchgehenden|besseren|tiefen|ruhigen|erholsamen)\s+schlaf|"
                  r"zum\s+(ein|durch)schlafen")

# Wortstämme, die eine Wirkung, Heilung, Krankheit oder einen Studienbeleg ausdrücken. Ein Satz, der
# einen davon enthält, wird entfernt. Bewusst streng: lieber fällt ein harmloser Satz weg, als dass
# eine nicht zugelassene Aussage stehen bleibt.
_STRICT = re.compile(
    r"verbesser|f[öo]rder|st[äa]rk|linder|\bheil|\bhilf|\bhelf|\bhalf\b|beug|sch[üu]tz|bek[äa]mpf|"
    r"\bwirk(?!stoff)|\bsenk|steiger|reduzier|verringer|unterst[üu]tz|beruhig|entspann|regulier|"
    r"stabilisier|aktivier|optimier|\bboost|hemm|antioxid|krank|infekt|erk[äa]lt|depress|\bangst|[äa]ngst|"
    r"schmerz|krebs|diabet|blutdruck|cholesterin|arthr|migr[äa]ne|demenz|alzheimer|therap|behand|symptom|"
    r"\bstudie|\brcts?\b|meta-?analys|\bbeleg|nachweis|klinisch|erwiesen|\beffekt|positiv|garantier|"
    r"cortisol|entz[üu]nd|immunabwehr|leistungsf[äa]hig|leistungssteiger|\bmangel|defizit|\d\s?%|"
    r"schlafqualit|durchschlaf|einschlaf|erhol(t|sam)|vitalit|anti-?aging|entgift|detox|"
    r"wundermittel|bew[äa]hrt|gesundheit|gesund\b|\bgesünder|risiko|"
    # Körperfunktionen: Einordnungssätze nennen keine Funktion — das tut nur die zugelassene Angabe
    r"immun|hormon|funktion|stoffwechsel|nervensystem|hirn|kognit|psych|muskelaufbau|knochendichte|"
    r"zellschutz|regeneration|erholung|energieprodukt|mitochond|" + _SLEEP_PROMISE,
    re.IGNORECASE,
)
# Für kurze Einnahmehinweise: praktische Angaben („hemmt die Aufnahme von Eisen“, „mit Fett einnehmen“)
# sollen bleiben, Wirkversprechen nicht.
_LIGHT = re.compile(
    r"f[öo]rder|st[äa]rk|linder|\bheil|\bhilf|\bhelf|beug|sch[üu]tz|bek[äa]mpf|\bwirk(?!stoff)|beruhig|"
    r"entspann|schlafqualit|schlaff|durchschlaf|krank|infekt|erk[äa]lt|depress|\bangst|schmerz|therap|"
    r"behand|symptom|\bstudie|\bbeleg|entz[üu]nd|cortisol|leistungssteiger|unterst[üu]tz|verbesser.*(schlaf|stimmung|leistung|fokus)|"
    r"aktivier|energieprodukt|mitochond|" + _SLEEP_PROMISE,
    re.IGNORECASE,
)

_SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+")


def violates(text: str | None, light: bool = False) -> bool:
    return bool(text) and bool((_LIGHT if light else _STRICT).search(text))


def sanitize(text: str | None, light: bool = False, max_sentences: int | None = None) -> str:
    """Entfernt jeden Satz, der eine Wirk-, Heil- oder Krankheitsaussage enthält."""
    if not text:
        return ""
    kept = [s.strip() for s in _SENTENCE_SPLIT.split(text.strip()) if s.strip() and not violates(s, light)]
    if max_sentences:
        kept = kept[:max_sentences]
    return " ".join(kept)


def sanitize_hint(text: str | None) -> str | None:
    """Kurzer Hinweis (ein Feld): Teile nach Semikolon/Gedankenstrich einzeln prüfen, damit ein
    praktischer Hinweis nicht wegen eines angehängten Wirkversprechens ganz verloren geht."""
    if not text:
        return None
    parts = [p.strip() for p in re.split(r"\s*[;]\s*|\s+[—–]\s+", text) if p.strip()]
    kept = [p for p in parts if not violates(p, light=True)]
    return "; ".join(kept) if kept else None


# ---------------------------------------------------------------------------
# Kartentexte
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class CardTexts:
    pitch: str
    evidence_reason: str
    categories: list[str]
    claim_ids: list[str]


def _fallback_context(goal: str | None) -> str:
    if not goal or goal.lower().startswith("basis"):
        return "Steht in deiner Basis-Auswahl nach deinen Profilangaben."
    return f"Steht in der Auswahl zu deinem Ziel „{goal}“."


def build_card_texts(
    name: str,
    substance_name: str | None,
    ingredients: list[str] | None,
    context: str | None,
    reason: str | None,
    goal: str | None,
) -> CardTexts:
    """Setzt die Texte einer Empfehlungskarte zusammen:
    Einordnung (frei formuliert, geprüft) + Wirkaussage (nur EU-Liste) bzw. der Hinweis, dass es
    keine zugelassene Angabe gibt."""
    intro = sanitize(context, max_sentences=2) or _fallback_context(goal)
    chosen = select_claims(claims_for(name, substance_name, ingredients), goal)
    if chosen:
        pitch = f"{intro} {claim_sentences(chosen)}"
        evidence = sanitize(reason, max_sentences=1)
        evidence = f"{evidence} {LISTED_REASON}".strip() if evidence else LISTED_REASON
    else:
        none = NO_CLAIM_SENTENCE.format(name=name)
        pitch = f"{intro} {none}"
        evidence = none
    return CardTexts(pitch=pitch, evidence_reason=evidence, categories=[c.area for c in chosen],
                     claim_ids=[c.id for c in chosen])


def claims_note(name: str, substance_name: str | None = None, ingredients: list[str] | None = None,
                goal: str | None = None, limit: int = 3) -> str:
    """Ein Satz für Erklärtexte: die zugelassenen Angaben zum Stoff — oder dass es keine gibt."""
    chosen = select_claims(claims_for(name, substance_name, ingredients), goal, limit)
    if not chosen:
        return NO_CLAIM_SENTENCE.format(name=name)
    return f"In der EU zugelassene Angaben: {claim_sentences(chosen)}"
