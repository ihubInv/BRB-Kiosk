# Central server + dashboard in one image.
# Build from the repo root:  docker build -t brb-kiosk-server .

FROM node:24-alpine AS dashboard
WORKDIR /app/dashboard
COPY dashboard/package.json dashboard/package-lock.json ./
RUN npm ci
COPY content/ /app/content/
COPY dashboard/ ./
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY content/ /app/content/
COPY --from=dashboard /app/dashboard/dist /app/dashboard/dist
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "src/index.js"]
