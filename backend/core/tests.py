from unittest.mock import patch

from django.db import OperationalError
from django.test import SimpleTestCase, override_settings


@override_settings(SECURE_SSL_REDIRECT=False)
class HealthCheckTests(SimpleTestCase):
    @patch("core.views.connection.ensure_connection")
    def test_healthy_database(self, connect):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["database"], "ok")
        connect.assert_called_once()

    @patch("core.views.connection.ensure_connection", side_effect=OperationalError)
    def test_database_unavailable(self, connect):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["database"], "unavailable")

    def test_rejects_post(self):
        self.assertEqual(self.client.post("/api/health/").status_code, 405)
