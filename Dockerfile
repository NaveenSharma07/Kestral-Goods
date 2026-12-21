
FROM node:22-alpine

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install dependencies, including tsx
RUN npm install --include=dev

# Copy application source
COPY . .

# Build React frontend
RUN npm run build

# Run Express in production mode
ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "start"]
