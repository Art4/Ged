# Short forms of the commands in AGENTS.md. Everything runs in Docker, nothing on the host.

export DOCKER_UID ?= $(shell id -u)
export DOCKER_GID ?= $(shell id -g)

NODE := docker compose run --rm node

.DEFAULT_GOAL := help

.PHONY: help build install test coverage lint webpack start installer npm npx shell

help: ## Shows this list
	@grep -E '^[a-z]+:.*##' $(firstword $(MAKEFILE_LIST)) | awk 'BEGIN {FS = ":.*## "}; {printf "%-12s %s\n", $$1, $$2}'

build: ## Builds the images of node and electron
	docker compose build node electron

install: ## Installs the dependencies
	$(NODE) npm ci

test: ## Runs the type check and the tests
	$(NODE) npm test

coverage: ## Runs the tests and checks the coverage floor
	$(NODE) npm run coverage

lint: ## Runs ESLint
	$(NODE) npx eslint .

webpack: ## Builds the assets of the pages
	$(NODE) npm run webpack

start: webpack ## Starts the app on a virtual screen, picture in dist/app-start.png
	docker compose run --rm electron

installer: ## Builds the installer for Windows into dist/, publishes nothing
	docker compose run --rm windows

npm: ## Runs npm, for example: make npm ARGS="outdated"
	$(NODE) npm $(ARGS)

npx: ## Runs a tool, for example: make npx ARGS="eslint main.js"
	$(NODE) npx $(ARGS)

shell: ## Opens a shell in the container
	$(NODE) bash
