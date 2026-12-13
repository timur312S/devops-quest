FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY tsconfig.json vite.config.mjs index.html ./
COPY src ./src
COPY public ./public
COPY docs/curriculum/90-day-blueprint.json ./docs/curriculum/
COPY scripts/version.mjs ./scripts/version.mjs
ARG APP_GIT_SHA=working-tree
ENV APP_GIT_SHA=$APP_GIT_SHA
RUN npm run build

FROM node:24-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
WORKDIR /app
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node scripts/serve.mjs scripts/speech-api.mjs ./scripts/
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "scripts/serve.mjs"]
