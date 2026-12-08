FROM python:3.13-slim
WORKDIR /app

COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY alembic.ini start.sh ./
COPY migrations ./migrations
CMD ["sh", "start.sh"]
