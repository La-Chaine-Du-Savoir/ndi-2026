# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Build Angular frontend & pre-compress static assets with gzip -9
# ==============================================================================
FROM node:24-alpine AS frontend
WORKDIR /front

# Dossier d'assets dans ndi2026/public/ à embarquer (ex: assets ou assets-slow)
ARG ASSETS_DIR=assets
ENV ASSETS_DIR=${ASSETS_DIR}

COPY ndi2026/package.json ndi2026/package-lock.json ./
RUN npm ci

COPY ndi2026/ ./
ENV NG_CLI_ANALYTICS=false
RUN ASSETS_DIR="${ASSETS_DIR#/}" \
 && ASSETS_DIR="${ASSETS_DIR%/}" \
 && ASSETS_DIR="${ASSETS_DIR:-assets}" \
 && test -d "public/${ASSETS_DIR}" \
 && find public -mindepth 1 -maxdepth 1 -type d \( -name 'assets' -o -name 'assets-*' \) ! -name "${ASSETS_DIR}" -exec rm -rf {} + \
 && ASSETS_DIR="${ASSETS_DIR}" npm run build -- --configuration production \
 && rm -f dist/ndi2026/3rdpartylicenses.txt \
 && find dist/ndi2026/browser -type f \( -name '*.html' -o -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.svg' -o -name '*.json' -o -name '*.ico' -o -name '*.glb' -o -name '*.gltf' -o -name '*.txt' -o -name '*.xml' \) -exec gzip -9 {} +

# ==============================================================================
# Stage 2: Build zero-dependency static Rust binary (musl + strip + UPX)
# ==============================================================================
FROM rust:1-alpine AS backend
RUN apk add --no-cache musl-dev upx

WORKDIR /app
COPY server/Cargo.toml server/build.rs ./
COPY server/src ./src
COPY --from=frontend /front/dist/ndi2026/browser /assets

ENV ASSETS_DIR=/assets

# Run unit tests (verifies 80-col constraint, no HTML in curl screens, client detection)
RUN cargo test --release

# Static musl binary optimized for minimal size
RUN RUSTFLAGS="-C target-feature=+crt-static -C link-arg=-s" cargo build --release \
 && upx --best --lzma /app/target/release/ndi-server

# ==============================================================================
# Stage 3: Minimal runtime image (FROM scratch = 0 B base OS)
# ==============================================================================
FROM scratch
COPY --from=backend /app/target/release/ndi-server /server

USER 65534:65534
EXPOSE 8080
ENV PORT=8080

ENTRYPOINT ["/server"]
