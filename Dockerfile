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
CMD ["sh", "-c", "python -m uvicorn saas_platform.backend.main:app --host 0.0.0.0 --port ${PORT:-10000}"]
