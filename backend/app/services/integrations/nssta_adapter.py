from typing import Dict
from app.core.config import get_settings


class NSSTATPACAdapter:
    """
    Integration-ready adapter for NSSTA TPAC (National Statistical Systems Training Academy) Portal.
    Until official NSSTA_API_BASE_URL and NSSTA_API_KEY are configured,
    the platform uses clearly labelled sample catalogue records stored locally.
    """

    def __init__(self) -> None:
        settings = get_settings()
        self.base_url = settings.NSSTA_API_BASE_URL
        self.api_key = settings.NSSTA_API_KEY

    def status(self) -> Dict:
        configured = bool(self.base_url and self.api_key)
        return {
            "provider": "NSSTA TPAC",
            "live_api_configured": configured,
            "mode": "live" if configured else "sample_catalogue_fallback",
            "note": (
                "Connected to NSSTA TPAC endpoint."
                if configured
                else "Using clearly labelled sample catalogue data until official NSSTA TPAC credentials are configured."
            ),
        }
