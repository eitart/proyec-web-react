# --- 1) Build del frontend ---
FROM node:24-alpine AS front
WORKDIR /front
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# --- 2) Backend + frontend estático ---
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    PUBLIC_DIR=/app/public \
    DB_PATH=/app/data/datitos.db
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/server.js backend/db.js ./
COPY --from=front /front/dist ./public
RUN mkdir -p /app/data && chown -R node:node /app
USER node
VOLUME /app/data
EXPOSE 3001
CMD ["node", "server.js"]
