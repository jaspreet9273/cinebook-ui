# CineBook UI

Frontend for the CineBook movie ticket booking system.
Built with React 19, TypeScript, Vite, Tailwind CSS, and Shadcn/ui.

## Tech Stack

| Layer         | Technology                                |
| ------------- | ----------------------------------------- |
| Framework     | React 19 + TypeScript                     |
| Build         | Vite 8                                    |
| Styling       | Tailwind CSS v4 + Shadcn/ui (Nova preset) |
| Routing       | React Router v7                           |
| Data Fetching | TanStack Query v5                         |
| Forms         | React Hook Form + Zod                     |
| State         | Zustand (auth)                            |
| HTTP          | Axios (with JWT refresh interceptor)      |
| Fonts         | Geist Variable                            |

## Getting Started

### Prerequisites

- Node.js 20+
- CineBook backend running (`npm run dev` from the backend root)

### Install and run

```bash
npm install
npm run dev
# Opens at http://localhost:5173
```

### Environment

Create a `.env` file in this directory:

```dotenv
VITE_API_URL=http://localhost:3000
```

### Seed test data

Before using the UI, seed the backend with movies, theatres, and shows:

```bash
# From the backend root (cinebook/)
npm run seed
```

This creates:

- Admin user → admin@cinebook.dev / Admin1234
- Regular user → jaspreet@cinebook.dev / User1234
- 3 movies, 2 theatres, shows for the next 7 days

## Pages

| Route              | Description                | Auth       |
| ------------------ | -------------------------- | ---------- |
| `/`                | Movie listing with filters | Public     |
| `/movies/:id`      | Movie detail + show times  | Public     |
| `/shows/:id/seats` | Seat selection grid        | Required   |
| `/booking/confirm` | Booking summary + pay      | Required   |
| `/booking/success` | Confirmation screen        | Required   |
| `/my-bookings`     | Booking history            | Required   |
| `/profile`         | User profile               | Required   |
| `/admin`           | Admin dashboard            | Admin only |
| `/admin/movies`    | Movie management           | Admin only |
| `/admin/theatres`  | Theatre management         | Admin only |
| `/admin/shows`     | Show scheduling            | Admin only |

## Project Structure

```
src/
├── api/              # All backend API calls (one file per service)
│   ├── client.ts     # Axios instance with JWT refresh interceptor
│   ├── auth.api.ts
│   ├── movies.api.ts
│   ├── shows.api.ts
│   ├── bookings.api.ts
│   └── payments.api.ts
├── components/
│   ├── ui/           # Shadcn components
│   ├── layout/       # Navbar, MainLayout, AdminLayout, ProtectedRoute
│   ├── movies/       # MovieCard, MovieGrid, MovieFilters
│   ├── shows/        # ShowCard, ShowList
│   ├── seats/        # SeatGrid, SeatLegend  ← main demo piece
│   ├── booking/      # BookingCard, BookingSummary
│   └── admin/        # MovieForm, TheatreForm, ShowForm
├── pages/
│   ├── auth/         # LoginPage, RegisterPage
│   ├── movies/       # MoviesPage, MovieDetailPage
│   ├── booking/      # SeatSelectionPage, BookingConfirmPage, MyBookingsPage
│   ├── user/         # ProfilePage
│   └── admin/        # AdminDashboardPage, AdminMoviesPage, etc.
├── hooks/            # useAuth, useBooking, useSeatSelection
├── store/
│   └── auth.store.ts # Zustand auth store with persistence
├── types/
│   └── index.ts      # All TypeScript interfaces
└── lib/
    ├── utils.ts      # cn, formatters, seat helpers
    └── constants.ts  # API URL, limits, color maps
```

## Scripts

```bash
npm run dev       # Start dev server
npm run build     # Type-check + build
npm run preview   # Preview production build
npm run lint      # ESLint
```
