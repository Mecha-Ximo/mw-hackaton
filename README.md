# NestJS HTTP Application

A basic NestJS HTTP application with sample endpoints.

## Installation

```bash
npm install
```

## Running the application

```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

## Available Endpoints

- `GET /` - Returns "Hello World!"
- `GET /info` - Returns API information (message, version, timestamp)
- `GET /health` - Returns health status and uptime

## Testing

Once the application is running, you can test the endpoints:

```bash
curl http://localhost:3000
curl http://localhost:3000/info
curl http://localhost:3000/health
```

The application runs on `http://localhost:3000` by default.
