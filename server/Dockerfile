FROM node:20-alpine

WORKDIR /usr/src/app

# Install server dependencies
COPY server/package*.json ./
RUN npm install --production

# Copy server source
COPY server/ .

# Copy mobile web app (served by the server at /m/)
COPY mobile/ ../mobile/

EXPOSE 47821

CMD ["npm", "start"]
