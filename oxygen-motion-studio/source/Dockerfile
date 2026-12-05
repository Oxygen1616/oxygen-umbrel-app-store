FROM mcr.microsoft.com/playwright:v1.56.1-noble
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && node -e "import('@remotion/renderer').then(r => r.ensureBrowser())"
COPY . .
ENV PORT=8010 DATA_DIR=/data NODE_ENV=production
EXPOSE 8010
CMD ["node", "server.mjs"]
