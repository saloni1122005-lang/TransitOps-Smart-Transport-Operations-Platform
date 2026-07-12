# TransitOps - Smart Transport Operations Platform

TransitOps is a modern transport operations dashboard built with Next.js, TypeScript, Prisma, SQLite, and Tailwind CSS. It includes role-based authentication, vehicle and driver management, trip dispatching, maintenance tracking, fuel and expense monitoring, and analytics.

## Features

- Secure login and protected dashboard routes
- Driver, vehicle, trip, maintenance, fuel, and expense management
- Trip draft creation and dispatch workflow
- Analytics dashboard with key operational metrics
- SQLite-backed local database with seeded demo data

## Tech Stack

- Next.js 14
- TypeScript
- Prisma ORM
- SQLite
- Tailwind CSS
- shadcn/ui
- Zustand + React Query

## Getting Started

1. Install dependencies
   ```bash
   npm install
   ```

2. Generate Prisma client and run migrations
   ```bash
   npx prisma generate
   npx prisma db push
   ```

3. Seed demo data
   ```bash
   npx prisma db seed
   ```

4. Start the development server
   ```bash
   npm run dev
   ```

5. Open the app in your browser
   ```text
   http://localhost:3000
   ```

## Demo Credentials

- Email: dispatch@transitops.io
- Password: password123

## Project Structure

- app/ - Next.js app router pages and API routes
- components/ - Reusable UI components
- lib/ - Auth, Prisma, and utility helpers
- prisma/ - Prisma schema and seed data
- store/ - Zustand stores
- types/ - Shared TypeScript types

## Notes

The app uses a local SQLite database stored in the Prisma folder for development.
