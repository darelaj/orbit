# Hosts Orbit as a static site. The local scanner server in server/ is not part of the image.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# Every build tool is a devDependency, so install them even when NODE_ENV=production is set.
RUN npm ci --include=dev
COPY . .
RUN npm run build

FROM nginx:1.30-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/headers.conf /etc/nginx/orbit-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
