from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import asyncio
import logging
import json
import os

from models.profile import RecommendationRequest
from models.recommendation import RecommendationResponse, SupplementRecommendation, ProductLink, SynergyResponse, CombinationCheckResponse
from services.claude_service import ClaudeService, finalize_explanation
from services import health_claims


def _clean_notes(items: list[dict]) -> list[dict]:
    """Kurze Hinweise (Produkte, Lebensmittel) dürfen keine Wirkaussage enthalten — siehe health_claims."""
    return [{**i, "note": health_claims.sanitize_hint(i.get("note"))} for i in items]
from services.pubmed_service import PubMedService
from services.vector_service import search_supplements, get_precomputed_supplement_info_single

router = APIRouter(prefix="/api/v1", tags=["Empfehlungen"])
logger = logging.getLogger(__name__)

claude_service = ClaudeService()
pubmed_service = PubMedService()

# Statische Supplement-DB einmal laden (food_sources vorberechnet, kein Claude-Call)
_SUPPLEMENT_DB: dict = {}
try:
    _router_dir = os.path.dirname(os.path.abspath(__file__))
    _db_path = os.path.normpath(os.path.join(_router_dir, "..", "data", "supplement_knowledge.json"))
    with open(_db_path, "r", encoding="utf-8") as _f:
        _SUPPLEMENT_DB = json.load(_f).get("supplements", {})
    logger.info(f"Supplement-DB geladen: {len(_SUPPLEMENT_DB)} Eintraege ({_db_path})")
except Exception as _e:
    logger.warning(f"Supplement-DB nicht ladbar: {_e}")


@router.post("/recommendations", response_model=RecommendationResponse)
async def get_recommendations(request: RecommendationRequest) -> RecommendationResponse:
    """
    Gibt personalisierte Supplement-Empfehlungen zurueck.

    Nimmt Nutzerprofil + gewaehltes Ziel entgegen,
    gibt Gruen/Gelb/Rot-Empfehlungen von Claude zurueck.
    """
    try:
        result = await claude_service.get_recommendations(
            profile=request.profile,
            goal=request.goal,
            limit=request.limit,
            exclude_ids=request.exclude_ids,
            db_only=request.db_only,
            bypass_cache=request.bypass_cache,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Unerwarteter Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Interner Serverfehler")


class PrecomputedRecommendationRequest(RecommendationRequest):
    offset: int = 0


@router.post("/recommendations/precomputed", response_model=RecommendationResponse)
async def get_precomputed_recommendations(
    request: PrecomputedRecommendationRequest,
) -> RecommendationResponse:
    """
    Vorberechnungs-Modus: nutzt die per scripts/precompute_recommendations.py
    vorab erzeugte Rangliste + Zusatzfelder statt bei jedem Öffnen alles neu
    zu generieren. Nur die individuellen Kartenfelder (Pitch etc.) werden
    noch frisch erzeugt — für die angeforderte Seite.
    """
    try:
        result = await claude_service.get_recommendations_from_precomputed(
            profile=request.profile,
            goal=request.goal,
            db_only=request.db_only,
            limit=request.limit,
            offset=request.offset,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Precomputed-Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Interner Serverfehler")


class SupplementSearchRequest(BaseModel):
    q: str
    limit: int = 10


@router.post("/supplements/search")
async def get_supplements_search(request: SupplementSearchRequest) -> dict:
    """
    Schnelle, tippfehler-tolerante Suche über die ~180 bekannten Supplements —
    kein LLM-Aufruf, direkt gegen die Postgres-Tabelle. Für die Suchleiste im
    Home Screen (Typeahead während der Nutzer tippt).
    """
    try:
        # search_supplements ist eine synchrone psycopg2-Abfrage — ohne
        # to_thread würde sie den Event-Loop dieser Instanz kurz blockieren,
        # während der Nutzer tippt (der Endpoint wird pro Tastenanschlag
        # aufgerufen, siehe supplement_search_bar.dart).
        results = await asyncio.to_thread(search_supplements, request.q, limit=request.limit)
        return {"results": results}
    except Exception as e:
        logger.error(f"Supplement-Suche Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Suche fehlgeschlagen")


class SupplementLookupRequest(BaseModel):
    supplement_id: str
    supplement_name: str
    db_only: bool = False
    bypass_cache: bool = False


@router.post("/recommendations/lookup", response_model=SupplementRecommendation)
async def get_supplement_lookup(request: SupplementLookupRequest) -> SupplementRecommendation:
    """
    Generiert die volle Supplement-Karte für einen Such-Treffer (Direktsuche,
    kein Ziel/Profil) — wird aufgerufen wenn der Nutzer in der Home-Screen-
    Suche auf ein Ergebnis tippt. Respektiert den KI-/Datenbank-Modus.
    """
    try:
        return await claude_service.get_supplement_detail(
            supplement_id=request.supplement_id,
            supplement_name=request.supplement_name,
            db_only=request.db_only,
            bypass_cache=request.bypass_cache,
        )
    except ValueError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Supplement-Lookup Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Karte konnte nicht erstellt werden")


class ExplainRequest(BaseModel):
    supplement_name: str
    substance_name: str | None = None


@router.post("/explain")
async def explain_supplement(request: ExplainRequest) -> dict:
    """
    Gibt eine einfache Laienerklarung fuer ein Supplement zurueck.
    Wird on-demand geladen wenn der Nutzer auf "Einfach erklaert" tippt.
    Prueft zuerst precomputed_supplement_info (siehe scripts/precompute_recommendations.py)
    bevor ein frischer Claude-Call gemacht wird.
    """
    supp_id = request.supplement_name.lower().strip().replace(" ", "-").replace("_", "-")
    precomputed = await asyncio.to_thread(get_precomputed_supplement_info_single, supp_id)
    if precomputed and precomputed.get("simple_explanation"):
        # Vorberechnete Texte stammen aus der Zeit vor der Claim-Prüfung — beim Ausliefern prüfen.
        return {"explanation": finalize_explanation(
            precomputed["simple_explanation"], request.supplement_name, request.substance_name,
        )}

    try:
        explanation = await claude_service.get_simple_explanation(
            supplement_name=request.supplement_name,
            substance_name=request.substance_name,
        )
        return {"explanation": explanation}
    except Exception as e:
        logger.error(f"Explain-Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erklaerung konnte nicht generiert werden")


class ProductsRequest(BaseModel):
    supplement_name: str
    substance_name: str | None = None
    categories: list[str] = []


@router.post("/products")
async def get_products(request: ProductsRequest) -> dict:
    """
    Gibt on-demand KI-generierte Kaufoptionen fuer ein Supplement zurueck.
    Wird lazy geladen wenn der Nutzer auf den Kauf-Button tippt.
    """
    try:
        links = await claude_service.get_product_suggestions(
            supplement_name=request.supplement_name,
            substance_name=request.substance_name,
            categories=request.categories,
        )
        return {"products": _clean_notes([l.model_dump() for l in links])}
    except Exception as e:
        logger.error(f"Produkt-Suche Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Produkte konnten nicht geladen werden")


class FoodSourcesRequest(BaseModel):
    supplement_name: str
    substance_name: str | None = None


@router.post("/food-sources")
async def get_food_sources(request: FoodSourcesRequest) -> dict:
    """
    Gibt natuerliche Lebensmittelquellen fuer einen Naehrstoff zurueck.
    Primaer aus supplement_knowledge.json (statisch, O(1)).
    Fallback auf Claude nur bei unbekannten Supplements.
    """
    # Supplement-ID ableiten: "Vitamin D3" -> "vitamin-d3"
    supp_id = request.supplement_name.lower().strip().replace(" ", "-").replace("_", "-")

    # 1. Statische DB-Suche
    entry = _SUPPLEMENT_DB.get(supp_id)
    if entry and entry.get("food_sources"):
        logger.info(f"food-sources: DB-Treffer fuer '{supp_id}'")
        return {"sources": _clean_notes(entry["food_sources"])}

    # 2. Substance-Name versuchen
    if request.substance_name:
        substance_id = request.substance_name.lower().strip().replace(" ", "-")
        entry = _SUPPLEMENT_DB.get(substance_id)
        if entry and entry.get("food_sources"):
            logger.info(f"food-sources: DB-Treffer via Substance fuer '{substance_id}'")
            return {"sources": _clean_notes(entry["food_sources"])}

    # 3. Vorberechnete Daten versuchen (siehe scripts/precompute_recommendations.py)
    precomputed = await asyncio.to_thread(get_precomputed_supplement_info_single, supp_id)
    if precomputed and precomputed.get("food_sources"):
        logger.info(f"food-sources: Precompute-Treffer fuer '{supp_id}'")
        return {"sources": _clean_notes(precomputed["food_sources"])}

    # 4. Fallback Claude (nur fuer unbekannte Supplements)
    logger.info(f"food-sources: Kein DB-Treffer fuer '{supp_id}' -- Claude-Fallback")
    try:
        sources = await claude_service.get_food_sources(
            supplement_name=request.supplement_name,
            substance_name=request.substance_name,
        )
        return {"sources": _clean_notes(sources)}
    except Exception as e:
        logger.error(f"Food-Sources Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Lebensmittelquellen konnten nicht geladen werden")


class SupplementInfo(BaseModel):
    id: str
    name: str
    substance_name: str | None = None
    enthaltene_wirkstoffe: list[str] = []


class DuplicateCheckRequest(BaseModel):
    new_supplement: SupplementInfo
    stack: list[SupplementInfo] = []


@router.post("/check-duplicates")
async def check_duplicates(request: DuplicateCheckRequest) -> dict:
    """
    Prueft semantisch ob das neue Supplement Wirkstoffe enthaelt
    die bereits im Stack vorhanden sind -- via Claude Haiku.
    Gibt { "duplicates": [ids], "reasoning": "..." } zurueck.
    """
    try:
        result = await claude_service.check_duplicate_in_stack(
            new_supplement=request.new_supplement.model_dump(),
            stack=[e.model_dump() for e in request.stack],
        )
        return result
    except Exception as e:
        logger.error(f"Duplikat-Check Fehler: {e}", exc_info=True)
        return {"duplicates": [], "reasoning": "Pruefung nicht verfuegbar."}


class StudiesRequest(BaseModel):
    supplement_name: str
    substance_name: str | None = None
    goal: str | None = None


@router.post("/studies")
async def get_studies(request: StudiesRequest) -> dict:
    """
    Gibt PubMed-Studien zurueck die die Wirksamkeit eines Supplements belegen.
    Wird on-demand geladen wenn der Nutzer auf "Studien" tippt.
    """
    try:
        query_name = request.substance_name or request.supplement_name
        goal = request.goal or "health benefits"
        studies = await pubmed_service.get_supplement_evidence(
            supplement_name=query_name,
            goal=goal,
            max_results=5,
        )
        return {
            "studies": [
                {
                    "pmid": s["pmid"],
                    "title": s["title"],
                    "abstract": s["abstract"],
                    "year": s["year"],
                    "url": f"https://pubmed.ncbi.nlm.nih.gov/{s['pmid']}/",
                }
                for s in studies
            ]
        }
    except Exception as e:
        logger.error(f"Studies-Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Studien konnten nicht geladen werden")


class SynergyRequest(BaseModel):
    profile: dict
    goal: str


@router.post("/synergies", response_model=SynergyResponse)
async def get_synergies(request: RecommendationRequest) -> SynergyResponse:
    """
    Gibt Claude-generierte Synergie-Empfehlungen zurück.

    Analysiert Nutzerprofil + Ziel und empfiehlt 3–4 Wirkstoff-Kombinationen
    die sich nachweislich gegenseitig verstärken.
    """
    try:
        result = await claude_service.get_synergies(
            profile=request.profile,
            goal=request.goal,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Synergy-Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Synergien konnten nicht geladen werden")


class CombinationCheckItem(BaseModel):
    name: str
    substance_name: str | None = None
    dosage: str


class CombinationCheckRequest(BaseModel):
    supplements: list[CombinationCheckItem]
    medications: list[str] = []


@router.post("/stack/combination-check", response_model=CombinationCheckResponse)
async def check_stack_combination(request: CombinationCheckRequest) -> CombinationCheckResponse:
    """
    Analysiert die komplette, aktuelle Supplement-Kombination des Nutzers auf
    Wechselwirkungen, Überdosierung (Summierung über mehrere Produkte) und
    doppelte Wirkstoffe. Ausgelöst über den "Kombination checken lassen"-
    Hinweis ab 8-10 gleichzeitig aktiven Supplements (siehe Flutter:
    combination_check_banner.dart) — der Stack selbst lebt nur lokal auf dem
    Gerät, wird also mit jeder Anfrage komplett mitgeschickt.
    """
    try:
        return await claude_service.check_stack_combination(
            supplements=request.supplements,
            medications=request.medications,
        )
    except ValueError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.error(f"Kombinationscheck-Fehler: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Kombinationscheck fehlgeschlagen")


@router.get("/health")
async def health():
    """Einfacher Health-Check -- prueft ob der Server laeuft."""
    return {"status": "ok", "service": "StackSense Backend"}
