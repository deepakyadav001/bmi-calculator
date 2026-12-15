FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
RUN node test.js
USER node
EXPOSE 8080
CMD ["node", "server.js"]
