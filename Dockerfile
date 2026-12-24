# 1. Build the app
FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
# The pages are built ahead of time and carry the public address in their link previews.
ARG SITE_URL=https://matecito.matiassauan.com
ENV SITE_URL=$SITE_URL
RUN npm run build

# 2. The final image: only what is needed to run
FROM node:24-alpine
# Links the published image to its repository on GitHub.
LABEL org.opencontainers.image.source=https://github.com/matzon1/arma-tu-mate
WORKDIR /app
ARG SITE_URL=https://matecito.matiassauan.com
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    SITE_URL=$SITE_URL
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget -q --spider http://127.0.0.1:3000/es || exit 1
CMD ["node", "server.js"]
