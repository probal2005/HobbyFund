from django.db import connection
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def health_check(request):
    database_status = "ok"

    try:
        connection.ensure_connection()
    except Exception:
        database_status = "unavailable"

    response_status = (
        status.HTTP_200_OK
        if database_status == "ok"
        else status.HTTP_503_SERVICE_UNAVAILABLE
    )

    return Response(
        {
            "application": "HobbyFund",
            "status": "ok" if database_status == "ok" else "degraded",
            "database": database_status,
            "message": "HobbyFund API is running.",
        },
        status=response_status,
    )
