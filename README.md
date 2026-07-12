# Announcement Board REST API

A highly secure, robust, and feature-rich Node.js REST API for managing announcements. It includes JWT-based user authentication (with token rotation), role-based resource access, security headers, rate limiting, logging, image upload integration, and interactive Swagger documentation.

---

## What is Done & Technologies Used

1. **HTTP Security Headers (Helmet)**:
   - Helmet is integrated globally in `app.js` to secure all API responses with standard HTTP security headers (X-Frame-Options, Content-Security-Policy, etc.).

2. **Cross-Origin Resource Sharing (CORS)**:
   - CORS is configured to only permit requests from domains specified in `ALLOWED_ORIGINS` (comma-separated list).
   - Standard CORS middleware was enhanced with a custom origin validator that rejects requests from disallowed domains with a `400 Bad Request` server error.

3. **Rate Limiting**:
   - `express-rate-limit` is applied strictly to auth routes (`/api/auth/*`).
   - Limit: **Maximum of 10 requests per IP within 15 minutes**.
   - Triggers a `429 Too Many Requests` status code with a JSON error message when exceeded.

4. **Structured Logging (Pino)**:
   - Standalone logger module initialized in `src/logger.js`.
   - `pino-http` middleware is used to log details of every incoming HTTP request and response.
   - Structured JSON logs track critical events (e.g. registration, login, announcement creation, image uploads) inside controller actions.

5. **Image Uploads (Multer + Cloudinary)**:
   - File uploads are handled using **Multer**, which temporarily saves file uploads to a local `uploads/` directory.
   - Uploaded files are sent to **Cloudinary** using its SDK.
   - The temporary file is deleted (`fs.unlink`) immediately after uploading to Cloudinary, ensuring local disk storage is kept clean.
   - The SQLite database stores the resulting Cloudinary HTTPS URL in the optional `imageUrl` field.
   - Users can create announcements without uploading a photo.

6. **Interactive Swagger Documentation**:
   - Swagger JSDoc generates documentation based on JSDoc route comments.
   - Endpoint descriptions include `multipart/form-data` schemas to allow testing file uploads directly from the Swagger UI at `/api-docs`.

7. **HTTP Requests Demo File**:
   - `requests.http` contains testing cases to perform registration, log in, view announcements, upload images, test CORS boundaries, and send 11 consecutive requests to demonstrate rate limiting.

---

## Project Structure

```
├── app.js               # Application entrypoint & Swagger setup
├── dev.db               # SQLite database file
├── package.json         # Dependencies & scripts configuration
├── requests.http        # HTTP test requests demonstrating all endpoints
├── test.jpg             # Placeholder 1x1 image used for file upload testing
├── uploads/             # Temp directory for Multer file uploads
├── prisma/
│   ├── schema.prisma    # Prisma schemas (User, Announcement, RefreshToken models)
│   ├── client.js        # Prisma client initialization
│   └── migrations/      # DB migration scripts
└── src/
    ├── config/          # Configurations (Cloudinary setup)
    ├── constants/       # Global constants (timeouts, token lifetime config)
    ├── controllers/     # Route handlers (auth & announcements controllers)
    ├── logger.js        # Standalone Pino logger configuration
    ├── middleware/      # Express middlewares (including JWT authentication)
    ├── routes/          # API route definitions
    ├── services/        # Auxiliary logic (tokens creation, Cloudinary storage handler)
    └── validators/      # Joi/Celebrate validation schemas
```

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Cloudinary account credentials (cloud name, API key, API secret)

### Installation & Configuration

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd announcement-board-rest-api
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   DATABASE_URL="file:./dev.db"
   JWT_SECRET="your_jwt_secret_key_at_least_256_bits"
   JWT_REFRESH_SECRET="your_refresh_secret_key_here"

   # Cloudinary integration keys
   CLOUDINARY_CLOUD_NAME="your_cloudinary_cloud_name"
   CLOUDINARY_API_KEY="your_cloudinary_api_key"
   CLOUDINARY_API_SECRET="your_cloudinary_api_secret"

   # Allowed origins for CORS (comma separated list)
   ALLOWED_ORIGINS="http://localhost:5173,http://localhost:3000"
   ```

4. **Run database migrations**:
   ```bash
   npm run prisma:migrate
   ```

5. **Generate Prisma client**:
   ```bash
   npm run prisma:generate
   ```

6. **Start the server in development mode**:
   ```bash
   npm run dev
   ```

The API docs will be available at: `http://localhost:3000/api-docs`

---

## Endpoints

### 1. Authentication (`/api/auth`)

#### Register User
* **POST** `/api/auth/register`
* **Request Body (JSON):**
  ```json
  {
    "username": "alice_test",
    "email": "alice@example.com",
    "password": "password123",
    "name": "Alice Cooper"
  }
  ```
* **Response:** `201 Created`
  Returns `accessToken`, `refreshToken`, and user object. Also sets `refreshToken` HTTP-only cookie.

#### Login User
* **POST** `/api/auth/login`
* **Request Body (JSON):**
  ```json
  {
    "username": "alice_test",
    "password": "password123"
  }
  ```
* **Response:** `201 Created`
  Returns `accessToken`, `refreshToken`, and user object. Also sets `refreshToken` HTTP-only cookie.

#### Refresh Access Token
* **POST** `/api/auth/refresh`
* **Request Body (JSON, Optional if HTTP-only Cookie is sent):**
  ```json
  {
    "refreshToken": "your_refresh_token"
  }
  ```
* **Response:** `200 OK`
  Returns a new `accessToken` and `refreshToken` pair.

#### Logout User
* **POST** `/api/auth/logout`
* **Request Body (Optional if Cookie is sent):**
  ```json
  {
    "refreshToken": "your_refresh_token"
  }
  ```
* **Response:** `204 No Content`
  Clears the HTTP-only cookie and deletes the token from database.

#### Get Profile (Protected)
* **GET** `/api/auth/me`
* **Headers:** `Authorization: Bearer <access_token>`
* **Response:** `200 OK`
  Returns authenticated user's profile.

---

### 2. Announcements (`/announcements`)

#### Get All Announcements (Public)
* **GET** `/announcements`
* **Query Parameters:**
  - `search` (string, optional) - Filter by title.
  - `sort` (string, optional) - Sort order: `newest` (default) or `oldest`.
  - `page` (integer, optional) - Pagination page (default: 1).
* **Response:** `200 OK` (includes array of announcements and pagination statistics)

#### Get Announcement by ID (Public)
* **GET** `/announcements/:id`
* **Response:** `200 OK`

#### Create Announcement (Protected)
* **POST** `/announcements`
* **Headers:** `Authorization: Bearer <access_token>`
* **Request Body (multipart/form-data):**
  - `title` (string, minLength: 5, required)
  - `description` (string, minLength: 10, required)
  - `price` (number, positive, required)
  - `category` (string, valid: `sale`, `service`, `job`, `other`, required)
  - `contactInfo` (string, minLength: 5, required)
  - `image` (file upload, binary, optional)
* **Response:** `201 Created`

#### Update Announcement (Protected - Owner Only)
* **PATCH** `/announcements/:id`
* **Headers:** `Authorization: Bearer <access_token>`
* **Request Body (multipart/form-data):**
  Any field is optional (same fields as creation, plus optional `image` file replacement).
* **Response:** `200 OK`

#### Delete Announcement (Protected - Owner Only)
* **DELETE** `/announcements/:id`
* **Headers:** `Authorization: Bearer <access_token>`
* **Response:** `204 No Content`

---

## Error Handling

Standard HTTP status codes are returned:
- `200` / `201` / `204` - Success codes.
- `400` - Bad Request (e.g. input validation fails, disallowed CORS origin).
- `401` - Unauthorized (Missing, expired, or invalid tokens/credentials).
- `403` - Forbidden (Attempting to edit or delete someone else's announcement).
- `404` - Not Found.
- `409` - Conflict (e.g. username/email already exists).
- `429` - Too Many Requests (Rate limiter exceeded).
- `500` - Internal Server Error.

All error responses return structured JSON:
```json
{
  "error": "Error message explanation"
}
```
