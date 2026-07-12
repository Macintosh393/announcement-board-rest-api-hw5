# Announcement Board REST API

A Node.js REST API for managing announcements with user authentication, role-based resource access (only owners can modify/delete announcements), token rotation, and interactive Swagger documentation.

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd announcement-board-rest-api-hw4
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:
   Create a `.env` file in the root directory:

```env
PORT=3000
DATABASE_URL="file:./dev.db"
JWT_SECRET="your_jwt_secret_key_here"
```

4. Run database migrations:

```bash
npm run prisma:migrate
```

5. Generate Prisma client:

```bash
npm run prisma:generate
```

6. Start the server in development mode:

```bash
npm run dev
```

The API docs will be available at: `http://localhost:3000/api-docs`

---

## API Documentation

All endpoints are documented with Swagger/OpenAPI specifications. View the interactive API docs at `/api-docs` when the server is running. You can also test requests directly from Swagger UI using the **Authorize** button (Bearer token).

### Base URL

```
http://localhost:3000
```

---

## Endpoints

### 1. Authentication (`/api/auth`)

#### Register User
* **POST** `/api/auth/register`
* **Request Body:**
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
* **Request Body:**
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
* **Request Body (Optional):**
```json
{
  "refreshToken": "optional_if_refresh_token_cookie_is_present"
}
```
* **Response:** `200 OK`
  Returns new `accessToken` and `refreshToken` pair.

#### Logout User
* **POST** `/api/auth/logout`
* **Request Body (Optional):**
```json
{
  "refreshToken": "optional_if_refresh_token_cookie_is_present"
}
```
* **Response:** `204 No Content`
  Clears the HTTP-only cookie and deletes the token from database.

#### Get Profile (Protected)
* **GET** `/api/auth/me`
* **Headers:** `Authorization: Bearer <access_token>`
* **Response:** `200 OK`
  Returns authenticated user's ID, username, display name, and registration timestamp.

---

### 2. Announcements (`/announcements`)

#### Get All Announcements (Public)
* **GET** `/announcements`
* **Query Parameters:**
  - `search` (string, optional) - Filter by title.
  - `sort` (string, optional) - Sort order: `newest` (default) or `oldest`.
  - `page` (integer, optional) - Pagination page (default: 1).
* **Response:** `200 OK`
```json
{
  "data": [
    {
      "id": 1,
      "title": "Used iPhone 13",
      "description": "Excellent condition, minimal usage",
      "price": 750,
      "category": "sale",
      "contactInfo": "john@example.com",
      "createdAt": "2026-06-16T10:30:00Z",
      "user": {
        "id": 1,
        "username": "alice_test",
        "name": "Alice Cooper"
      }
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "totalPages": 1,
    "perPage": 10
  }
}
```

#### Get Announcement by ID (Public)
* **GET** `/announcements/:id`
* **Response:** `200 OK`

#### Create Announcement (Protected)
* **POST** `/announcements`
* **Headers:** `Authorization: Bearer <access_token>`
* **Request Body:**
```json
{
  "title": "Used iPhone 13",
  "description": "Excellent condition, minimal usage",
  "price": 750,
  "category": "sale",
  "contactInfo": "john@example.com"
}
```
* **Response:** `201 Created`

#### Update Announcement (Protected - Owner Only)
* **PATCH** `/announcements/:id`
* **Headers:** `Authorization: Bearer <access_token>`
* **Request Body:** (Any fields are optional)
```json
{
  "title": "Updated Title",
  "price": 699
}
```
* **Response:** `200 OK`

#### Delete Announcement (Protected - Owner Only)
* **DELETE** `/announcements/:id`
* **Headers:** `Authorization: Bearer <access_token>`
* **Response:** `204 No Content`

---

## Categories

Valid announcement categories:
- `sale` - For selling items
- `service` - For services offered
- `job` - For job postings
- `other` - Other announcements

---

## Error Handling

The API returns standard HTTP status codes:
- `200` - Success
- `201` - Created
- `204` - No Content
- `400` - Bad Request (e.g. input validation fail)
- `401` - Unauthorized (Missing, expired, or invalid token)
- `403` - Forbidden (Attempting to edit or delete someone else's announcement)
- `404` - Not Found
- `409` - Conflict (e.g. registering username/email already taken)
- `500` - Server Error

Error response body structure:
```json
{
  "error": "Reason for error"
}
```

---

## Technology Stack

- **Framework:** Express.js
- **Database:** Prisma ORM (with SQLite)
- **Validation:** Celebrate (Joi)
- **Documentation:** Swagger UI & Swagger JSDoc

---

## Project Structure

```
├── app.js               # Application entrypoint & Swagger setup
├── requests.http        # HTTP test requests demonstrating all endpoints
├── prisma/
│   ├── schema.prisma    # Prisma schemas (User, Announcement, RefreshToken)
│   ├── client.js        # Prisma client initialization
│   └── migrations/      # DB migration scripts
└── src/
    ├── constants/       # Global constants (timeouts, token lifetime config)
    ├── controllers/     # Route handlers (auth & announcements controllers)
    ├── middleware/      # Express middlewares (including JWT authentication)
    ├── routes/          # API route definitions
    ├── services/        # Auxiliary logic (tokens creation, cookies setting)
    └── validators/      # Celebrate validation schemas
```
