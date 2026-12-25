# Sandbox image: compilers and the runner only. No secret, no expected answer.
FROM debian:bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends gcc g++ libc6-dev python3 \
 && rm -rf /var/lib/apt/lists/*
COPY runner.py /judge/runner.py
ENV HOME=/work TMPDIR=/work PYTHONDONTWRITEBYTECODE=1
USER 65534:65534
ENTRYPOINT ["python3", "-I", "/judge/runner.py"]
