import logging

from django.db import OperationalError, connection
from django.http import JsonResponse
from django.views.decorators.http import require_GET


logger = logging.getLogger(__name__)


@require_GET
def health_check(request):
    try:
        connection.ensure_connection()
    except OperationalError:
        logger.warning("Database unavailable during health check")
        return JsonResponse(
            {"application": "HobbyFund", "status": "degraded", "database": "unavailable"},
            status=503,
        )

    return JsonResponse(
        {"application": "HobbyFund", "status": "ok", "database": "ok"},
    )
