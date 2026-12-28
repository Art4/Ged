# Keep the major version in step with node-version in .github/workflows/tests.yml
FROM node:24-bookworm-slim

RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates git \
    && rm -rf /var/lib/apt/lists/*

# The container runs as the user of the host (see docker-compose.yml), who has no home here
ENV HOME=/home/ged \
    npm_config_update_notifier=false
RUN mkdir -p /home/ged && chmod 777 /home/ged

WORKDIR /app
