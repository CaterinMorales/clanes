FROM node:22-slim AS build
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# cache-bust: subir este valor si el builder reusa una capa vieja de npm ci/build
ARG CACHE_BUST=20260723-2
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
ARG CACHE_BUST=20260723-2
RUN npm ci --omit=dev && npx prisma generate
COPY --from=build /app/dist ./dist
CMD ["node", "dist/main"]
