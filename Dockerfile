# syntax=docker/dockerfile:1

# The export is plain static files, so build once on the host platform and reuse it for every architecture.
FROM --platform=$BUILDPLATFORM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Optional: where the feedback form posts. Unset, it goes to the Xenkio maintainers.
ARG NEXT_PUBLIC_FEEDBACK_API_URL=
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 80
