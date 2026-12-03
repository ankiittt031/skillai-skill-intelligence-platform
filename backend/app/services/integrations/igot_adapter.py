from typing import Dict
from app.core.config import get_settings


class IGOTKarmayogiAdapter:
    """
    Integration-ready adapter for iGOT Karmayogi API.
    Until official IGOT_API_BASE_URL and IGOT_API_KEY are configured,
    the platform uses clearly labelled sample catalogue records stored locally.
    """

    def __init__(self) -> None:
        settings = get_settings()
        self.base_url = settings.IGOT_API_BASE_URL
        self.api_key = settings.IGOT_API_KEY

    def status(self) -> Dict:
        configured = bool(self.base_url and self.api_key)
        return {
            "provider": "iGOT Karmayogi",
            "live_api_configured": configured,
            "mode": "live" if configured else "sample_catalogue_fallback",
            "note": (
                "Connected to iGOT Karmayogi endpoint."
                if configured
                else "Using clearly labelled sample catalogue data until official iGOT API credentials are configured."
            ),
        }
