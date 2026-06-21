FROM node:20-alpine AS base

WORKDIR /app
RUN npm install -g pnpm@8

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM node:20-alpine AS production

WORKDIR /app
RUN npm install -g pnpm@8

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

COPY --from=base /app/dist ./dist
COPY --from=base /app/src/db/migrations ./dist/db/migrations

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "dist/index.js"]
