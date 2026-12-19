"""Production WSGI entry point for the FloodGuard AI Flask API.

Gunicorn / waitress / uWSGI can import ``app`` directly. The Flask application
(and the Decision Tree model + tehsil boundary layer) is created once per
worker at import time, so run with a single worker unless you have sized memory
for one model copy per worker.

Example (from ``backend/``):

    gunicorn --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 120 wsgi:app

Or from the repository root:

    gunicorn --pythonpath backend --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 120 wsgi:app
"""

from __future__ import annotations

import logging

from app import create_app

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

app = create_app()
