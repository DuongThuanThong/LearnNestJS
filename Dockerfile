FROM node:26-alpine AS builder
WORKDIR /src/app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN npx prisma generate
COPY . .
RUN npm run build

FROM node:26-alpine AS deps
WORKDIR /src/app
COPY package*.json ./
ENV NODE_ENV=production
COPY --from=builder /src/app/prisma ./prisma
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts \
 && npx prisma generate \
 && npm cache clean --force

FROM node:26-alpine AS migration
WORKDIR /src/app
COPY package*.json ./
ENV NODE_ENV=production
RUN --mount=type=cache,target=/root/.npm npm ci
COPY --from=builder /src/app/prisma ./prisma
COPY --from=builder /src/app/prisma7.config.ts ./
CMD ["npx","prisma","migrate","dev"]


FROM node:26-alpine AS runtime
WORKDIR /src/app
COPY package*.json ./
ENV NODE_ENV=production
COPY --from=deps /src/app/node_modules ./node_modules
COPY --from=builder /src/app/dist ./dist
USER node
CMD ["node","dist/main"]
