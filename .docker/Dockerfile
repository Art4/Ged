# Keep the major version in step with node-version in .github/workflows/tests.yml
FROM node:24-bookworm-slim AS node

RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates git \
    && rm -rf /var/lib/apt/lists/*

# The container runs as the user of the host (see docker-compose.yml), who has no home here
ENV HOME=/home/ged \
    npm_config_update_notifier=false
RUN mkdir -p /home/ged && chmod 777 /home/ged

WORKDIR /app

# What Electron needs to run, and a virtual screen to run it on
FROM node AS electron

RUN apt-get update \
    && apt-get install --yes --no-install-recommends \
        dbus imagemagick libasound2 libgbm1 libgtk-3-0 libnotify4 libnss3 libsecret-1-0 libxss1 libxtst6 xauth xvfb \
    && rm -rf /var/lib/apt/lists/*

COPY check-start.sh /usr/local/bin/check-start
RUN chmod 755 /usr/local/bin/check-start
