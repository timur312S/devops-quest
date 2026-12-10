.PHONY: check build serve infra-check
check:
	npm run check
build:
	npm run build
serve:
	npm run serve
infra-check:
	node scripts/check-infrastructure.mjs
