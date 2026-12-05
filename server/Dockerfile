FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app

# Install deps first so this layer is cached until package files change
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY src ./src

USER node
EXPOSE 5000
CMD ["node", "src/index.js"]
