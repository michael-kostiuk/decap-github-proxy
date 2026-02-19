FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy server code
COPY server.js ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

# Expose port
EXPOSE 3001

# Environment variables (set these at runtime)
# GITHUB_CLIENT_ID
# GITHUB_CLIENT_SECRET
# OAUTH_REDIRECT_URI
# CMS_ORIGIN

CMD ["node", "server.js"]
