FROM node:22-alpine

WORKDIR /app

# Copy only the dependency files first: Docker caches this layer
# and only reinstalls if package.json changes
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the rest of the code
COPY . .

EXPOSE 3000

CMD ["npm", "start"]