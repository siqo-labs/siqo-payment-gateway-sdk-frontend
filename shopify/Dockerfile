FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app/sdk/typescript
COPY sdk/typescript/package.json sdk/typescript/package-lock.json ./
RUN npm ci
COPY sdk/typescript ./
RUN npm run build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . ./
RUN npx prisma generate && npm run build && npm prune --omit=dev && npm cache clean --force && chown -R node:node prisma
ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["npm", "run", "docker-start"]
