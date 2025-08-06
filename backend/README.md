# SmartCloset AI Backend

Backend API server for the SmartCloset AI application, providing authentication, wardrobe management, and AI-powered features.

## Features

- **Authentication System**
  - Custom email/password authentication with bcrypt hashing
  - Google OAuth 2.0 integration
  - JWT-based authentication with refresh token rotation
  - Rate limiting and security middleware

- **Security**
  - Helmet.js for security headers
  - CORS configuration
  - Input validation with express-validator
  - Rate limiting for API endpoints

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Start MongoDB (if running locally):
```bash
mongod
```

4. Run the development server:
```bash
npm run dev
```

The server will start on `http://localhost:3001`

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGODB_URI` | MongoDB connection string | Yes |
| `JWT_SECRET` | Secret key for JWT tokens | Yes |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | No |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | No |
| `PORT` | Server port | No (default: 3001) |
| `FRONTEND_URL` | Frontend application URL | No (default: http://localhost:5173) |

### API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/google` - Initiate Google OAuth
- `GET /api/auth/google/callback` - Google OAuth callback
- `GET /api/auth/profile` - Get user profile (protected)
- `POST /api/auth/logout` - Logout user

#### Health Check
- `GET /api/health` - API health status

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Development

### Project Structure

```
src/
├── config/          # Configuration files
├── controllers/     # Route controllers
├── middleware/      # Express middleware
├── models/          # Database models
├── routes/          # API routes
├── services/        # Business logic
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
└── test/            # Test files
```

### Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode

## Production Deployment

1. Build the application:
```bash
npm run build
```

2. Set production environment variables
3. Start the server:
```bash
npm start
```

## Security Considerations

- Change default JWT secrets in production
- Use HTTPS in production
- Configure proper CORS origins
- Set up proper rate limiting
- Use MongoDB Atlas or secure MongoDB instance
- Enable Google OAuth for production use