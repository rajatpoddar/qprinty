# Use official Node.js 18 Lightweight Image
FROM node:18-alpine

# Security: Don't run as root
# Create app directory
WORKDIR /usr/src/app

# Install dependencies first (better Docker caching)
COPY package*.json ./
RUN npm install --production

# Bundle app source
COPY . .

# Expose port
EXPOSE 47821

# Start server
CMD ["npm", "start"]
