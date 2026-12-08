FROM golang:1.27.4-bookworm AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/showcase ./cmd/showcase

FROM debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates tzdata webp ffmpeg chromium \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /out/showcase /usr/local/bin/showcase
ENV TZ=UTC HOME=/tmp SERVER_HOST=0.0.0.0 SERVER_PORT=8080
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["showcase"]
CMD ["serve"]
