FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=10000

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY quantum_ares_core ./quantum_ares_core
COPY saas_platform ./saas_platform
COPY docs/examples ./docs/examples
COPY backend ./backend

RUN useradd --create-home --uid 10001 appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.getenv('PORT', '10000') + '/api/v1/health', timeout=3)"
CMD ["sh", "-c", "python -m uvicorn saas_platform.backend.main:app --host 0.0.0.0 --port ${PORT:-10000}"]
