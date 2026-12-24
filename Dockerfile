FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DATABASE_PATH=/data/app.db
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/src/lib ./src/lib
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
# Register beim Start und danach täglich prüfen, neu laden ab 7 Tagen Alter.
CMD ["sh", "-c", "(while true; do node scripts/import-stations.ts --if-older-than 7; sleep 86400; done) & exec node build"]
