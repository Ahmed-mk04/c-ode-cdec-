FROM node:24.22.3-bookworm-slim AS build

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json prisma7.config.js ./
COPY prisma ./prisma

# Installs pinned dependencies (including the Prisma schema engine) and
# generates the client explicitly so generation does not depend on npm's
# lifecycle-script policy.
RUN mkdir -p src/generated \
  && npm ci \
  && npx prisma generate

FROM build AS migrate

COPY src ./src

CMD ["npx", "prisma", "migrate", "deploy"]

FROM node:24.22.3-bookworm-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system c_ode \
  && useradd --system --gid c_ode --create-home c_ode

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY --from=build /app/src/generated ./src/generated
COPY src ./src
COPY prisma ./prisma
COPY prisma7.config.js ./

USER c_ode

EXPOSE 5000

CMD ["node", "src/server.js"]
