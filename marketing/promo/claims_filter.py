"""Wendet die Claim-Prüfung des Backends (backend/services/health_claims.py) auf eine
Empfehlungs-Antwort an — damit die App-Bilder im Clip schon den neuen Stand zeigen,
auch wenn das Live-Backend noch die alte Fassung ausliefert.
Aufruf: python claims_filter.py < antwort.json > gefiltert.json"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from services import health_claims as hc

sys.stdin.reconfigure(encoding="utf-8"); sys.stdout.reconfigure(encoding="utf-8")
data = json.load(sys.stdin)
goal = data.get("goal")
for r in data.get("recommendations", []):
    t = hc.build_card_texts(r["name"], r.get("substance_name"), r.get("enthaltene_wirkstoffe") or [],
                            r.get("pitch"), r.get("evidence_reason"), goal)
    r.update(pitch=t.pitch, evidence_reason=t.evidence_reason, categories=t.categories, secondary_benefit=None,
             intake_hint=hc.sanitize_hint(r.get("intake_hint")),
             intake_time=hc.sanitize_hint(r.get("intake_time")) or "Siehe Herstellerangabe")
json.dump(data, sys.stdout, ensure_ascii=False)
