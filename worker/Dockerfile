FROM node:22-bookworm-slim

ENV NODE_ENV=production
ENV PORT=8787
ENV FFMPEG_PATH=/usr/bin/ffmpeg
ENV RENDER_OUTPUT_DIR=/app/render-output

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates fonts-dejavu-core \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /app/render-output \
  && chown -R node:node /app

WORKDIR /app
COPY --chown=node:node package.json server.mjs ./
RUN npm install --omit=dev --no-audit --no-fund
USER node

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:8787/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm", "start"]
