FROM node:20.14.0-bullseye AS dependencies
ENV APP_ENV=production

ARG GITLAB_TOKEN

RUN apt-get update && apt-get install -y \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

RUN echo "@suppa:registry=https://git.modern-expo.com/api/v4/projects/106/packages/npm/" > ~/.npmrc && \
    echo "//git.modern-expo.com/api/v4/projects/106/packages/npm/:_authToken=${GITLAB_TOKEN}" >> ~/.npmrc && \
    echo "@suppa:registry=https://git.modern-expo.com/api/v4/projects/114/packages/npm/" >> ~/.npmrc && \
    echo "//git.modern-expo.com/api/v4/projects/114/packages/npm/:_authToken=${GITLAB_TOKEN}" >> ~/.npmrc

WORKDIR ./app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml ./

RUN pnpm install


FROM node:20.14.0-bullseye AS builder

WORKDIR ./app

COPY . .
COPY --from=dependencies /app/node_modules ./node_modules

RUN npm run build


FROM node:20.14.0-bullseye

# Оновлюємо репозиторії і встановлюємо системні залежності для нативних модулів
RUN apt-get update && apt-get install -y \
    git \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm

ARG GITLAB_TOKEN

RUN echo "@suppa:registry=https://git.modern-expo.com/api/v4/projects/106/packages/npm/" > ~/.npmrc && \
    echo "//git.modern-expo.com/api/v4/projects/106/packages/npm/:_authToken=${GITLAB_TOKEN}" >> ~/.npmrc && \
    echo "@suppa:registry=https://git.modern-expo.com/api/v4/projects/114/packages/npm/" >> ~/.npmrc && \
    echo "//git.modern-expo.com/api/v4/projects/114/packages/npm/:_authToken=${GITLAB_TOKEN}" >> ~/.npmrc

RUN pnpm config set enable-pre-post-scripts true

WORKDIR ./app

COPY tsconfig.json ./
COPY --from=builder /app/dist ./dist
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/pnpm-lock.yaml /app/package.json ./

CMD ["npm", "run", "start:prod"]