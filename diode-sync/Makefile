VERSION ?= 1.0.0
IMAGE_NAME ?= diode-sync:$(VERSION)

.PHONY: test install-dev pack clean

install-dev:
	python3 -m pip install -U pip setuptools wheel
	python3 -m pip install -r requirements-dev.txt
	python3 -m pip install -e .

test:
	pytest -q

pack:
	VERSION=$(VERSION) IMAGE_NAME=$(IMAGE_NAME) ./pack.sh

clean:
	rm -rf dist .pytest_cache src/*.egg-info *.egg-info
