# Rentora – Multi-Vendor Rental Marketplace

Rentora is a rental marketplace built using the MERN stack where users can rent products from other people instead of buying them. Owners can list products they are not currently using, and customers can rent them based on their requirements.

Users can list and rent different types of products, including cars, bikes, cameras, laptops, electronics, power tools, musical instruments, and camping equipment. Rentals can be booked by the hour, day, week, or month.

## Why I Built This

Many people have products that they rarely use, while others need those same products for a short period. Buying something for temporary use can be expensive and unnecessary.

Rentora solves this problem by connecting product owners with people who need to rent those products. It provides a single platform to list products, check availability, request bookings, manage payments, and track rentals.

## Main Features

### User Roles

A single user account can work as both a customer and an owner. Admin accounts are created separately.

Customer:
- Browse products and filter them based on category, price, location, and availability.
- Add products to a wishlist.
- Request bookings and complete payments after owner approval.
- Track current and previous rentals.
- Communicate with product owners.
- Cancel bookings based on the cancellation policy.
- Leave reviews and raise disputes.

Owner:
- Add, update, and manage rental products.
- Upload multiple product images.
- Set rental prices and manage product availability.
- Block unavailable dates.
- Accept or reject booking requests.
- Manage product handovers and returns.
- Track rental earnings and customer reviews.

Admin:
- Manage users, owners, products, and categories.
- Review and approve reported listings.
- Verify owners and manage account status.
- Monitor bookings and transactions.
- Handle customer disputes and refunds.
- View overall platform statistics.

## Important Workflows

### Authentication and Security

Implemented JWT-based authentication and bcrypt password hashing. Added Zod validation for API requests, along with Helmet, CORS, and rate limiting. Account status is checked during login and authenticated requests. Password reset uses secure, single-use tokens with expiration.

### Dynamic Categories

Instead of creating separate database structures for every product type, I used a dynamic category system.

Each category can define its own specifications and rental options. For example, cameras can have fields like resolution and lens type, while bikes can have fields like engine capacity and model year. These specifications are stored using MongoDB's flexible Map structure.

### Search and Filtering

Implemented product search and filtering based on product name, brand, model, category, location, price range, rental type, condition, ratings, and availability.

Used MongoDB text indexes, geospatial indexes, sorting, and pagination to handle product queries efficiently.

### Booking and Availability Management

Implemented date-range availability checks to prevent overlapping bookings.

Only confirmed and active bookings block product availability. Owners can also manually block dates when their products are unavailable.

Used atomic product-level locking during booking confirmation to prevent two customers from booking the same product for overlapping dates at the same time.

### Pricing and Payments

All rental calculations happen on the backend to avoid depending on values sent from the frontend.

The server calculates rental charges, a 5% service fee, security deposits, and cancellation refunds.

Integrated Stripe PaymentIntents and webhook verification for payment processing. Also included a mock payment mode for local development and testing.

## Tech Stack

Frontend:
React 18, Vite, JavaScript, Tailwind CSS, React Router, Axios, Context API, React Hook Form, Zod, Recharts, and Lucide Icons.

Backend:
Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt, Multer, Cloudinary, Stripe, and Zod.

Testing:
Vitest, Supertest, mongodb-memory-server, and Postman.

## Architecture

The application follows a client-server architecture.

React handles the frontend, and Axios communicates with the Express REST APIs using JWT authentication.

The backend is organized into separate layers:

- Routes handle API endpoints and request validation.
- Controllers handle incoming requests and responses.
- Services contain business logic, database queries, and booking operations.
- Integrations handle external services such as Cloudinary, Stripe, and email.

MongoDB is used as the primary database, with Mongoose handling schemas, relationships, and database operations.

## Database Design

The backend contains 15 MongoDB models.

Some important models include:

- User: Stores user accounts, roles, authentication details, and account status.
- Category: Stores product categories, subcategories, and dynamic specification fields.
- Product: Stores rental listings, pricing, availability, and product specifications.
- Booking: Manages the complete rental lifecycle, including booking status, pricing, handover, and returns.
- Payment: Tracks payment intents and payment status.
- Transaction: Maintains rental payments, owner earnings, service fees, deposits, and refunds.
- Review: Stores customer ratings and feedback.
- Wishlist: Stores products saved by customers.
- Notification: Manages user notifications.
- Conversation and Message: Handle communication between owners and customers.
- Dispute: Tracks booking-related complaints and their resolution.
- Report: Stores reported listings.
- SavedSearch: Stores users' saved search filters.
- AuditLog: Maintains records of admin and security-related activities.

Separate collections are used for growing data such as bookings, messages, transactions, reviews, and notifications instead of continuously increasing the size of user or product documents.

## Booking Lifecycle

A booking follows this process:

Pending → Approved → Payment Pending → Confirmed → Active → Completed.

Owners can approve or reject requests. Once approved, customers can proceed with payment. After successful payment, the booking gets confirmed.

The system also supports cancellation and dispute handling based on booking status and cancellation policies.

## API Structure

All backend APIs use the `/api` base path.

The main API modules include:

- Authentication: Registration, login, logout, profile management, and password reset.
- Categories: Create, update, retrieve, and delete categories.
- Products: Create listings, update products, search, check availability, upload images, and manage blocked dates.
- Bookings: Request bookings, generate price quotes, approve or reject requests, manage handovers, returns, and cancellations.
- Payments: Create payment intents, confirm payments, process webhooks, and handle refunds.
- Dashboard: Customer dashboard, owner dashboard, earnings, and transaction history.
- Social Features: Reviews, wishlists, notifications, messaging, and saved searches.
- Admin: User management, product moderation, booking monitoring, reports, and dispute resolution.

## Testing

Implemented backend tests using Vitest and Supertest.

Used mongodb-memory-server to run tests without requiring a separate local MongoDB instance.

Also created a Postman collection for manually testing the APIs.

## Local Setup

Requirements:
- Node.js 18 or later.
- MongoDB local installation or MongoDB Atlas.

Backend setup:

```bash
cd server
cp .env.example .env
npm install
npm run seed:categories
npm run seed:admin
npm run dev
```

Frontend setup:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

The React application runs at `http://localhost:5173`.

## Current Limitations

- Email delivery requires an SMTP or transactional email provider for production.
- Product image uploads require valid Cloudinary credentials.
- Live Stripe checkout requires Stripe's React integration to collect card details.
- JWT logout currently clears the token on the client side. Tokens remain valid until expiration unless token invalidation is added.

## Project Goal

The goal of Rentora is to build a practical rental marketplace that handles the complete process, from product listing and discovery to booking, payments, availability management, and returns.

The main focus is on building a reliable backend with proper database design, secure APIs, booking conflict prevention, payment handling, and role-based access control.

### Development Activities Using Code0 – Rentora

1. Application Understanding and Architecture**
Used Code0 to understand the project requirements, break down the application into customer, owner, and admin modules, and plan the frontend and backend architecture. I independently reviewed the folder structure, API flow, and database relationships. This helped establish a clear development structure before implementation.

2. Backend API Development
Used Code0 to assist in creating Express.js REST APIs for authentication, product listings, bookings, payments, and dashboard operations. I verified the API responses, request validation, authentication middleware, and error handling using Postman. This helped speed up API development while maintaining consistent endpoint structures.

3. Database Design and Integration
Used Code0 to assist with designing MongoDB schemas and integrating Mongoose models for users, products, categories, bookings, payments, and transactions. I independently checked schema relationships, validation rules, indexes, and database operations. This resulted in a structured database design that supports the marketplace workflows.

4. Booking Logic and Payment Integration
Used Code0 to assist with implementing booking availability checks, overlapping date validation, atomic locking, rental price calculations, and Stripe PaymentIntents. I independently tested booking conflicts, payment status updates, webhook verification, and cancellation scenarios. This helped improve booking reliability and payment workflow handling.

5. Debugging, Refactoring and Testing
Used Code0 to identify potential issues, improve existing code, and assist in writing backend tests using Vitest, Supertest, and mongodb-memory-server. I independently ran the tests, checked API behavior, and verified edge cases. This improved code consistency, reduced development issues, and made the backend easier to maintain.