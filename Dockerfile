FROM ghcr.io/zecrocks/zecd:0.11.0-rc1@sha256:37ad8a80db6e68931e172eb828066c8948c06404b081943955b00c9febf17e29 AS wallet
FROM node:24-bookworm
WORKDIR /app
RUN npm install --global pnpm@10.33.1
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm exec vite build && mkdir /state && chown node:node /state node_modules/.vite-temp
COPY --from=wallet /usr/local/bin/zecd /usr/local/bin/zecd
USER node
ENV ZECD_BIN=/usr/local/bin/zecd
CMD ["bash", "scripts/run-testnet-demo.sh", "--container"]
