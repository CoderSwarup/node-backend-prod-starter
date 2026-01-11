# Modular Monolith Backend Starter Template

A production-grade, modular monolith Node.js backend designed for scalability, observability, and developer experience. Built with TypeScript, Express, Prisma, and a comprehensive monitoring stack.

## Architecture & Design

This project follows a **Modular Monolith** architecture, emphasizing separation of concerns and type safety.

### Core Concepts

- **Modular Design**: Business logic is encapsulated in self-contained properties under `src/modules` (e.g., `Auth`), each extending a `BaseModule` for lifecycle management.
- **Centralized Context**: A `Context` singleton manages shared resources like the Database Client (Prisma) and System Events, injected into modules during initialization.
- **Layered Application**:
  - **Controllers**: Handle HTTP requests, validation (Zod), and response formatting.
  - **Services**: encapsulate business logic and reusable operations.
  - **Repositories**: (Optional/Implicit via Prisma) Handle data access.
- **Observability First**: Metrics (Prometheus), Logging (Loki), and Visualization (Grafana) are first-class citizens, not afterthoughts.

### Request Flow

1. **Infrastructure Layer**: Helmet, CORS, Rate Limiting, Compression.
2. **Observability Layer**: Request ID tagging, HTTP Logging (Morgan), Metrics Collection.
3. **Application Layer**: Module Routing -> Controllers -> Services -> Database.
4. **Error Handling**: Centralized global error handler with standardized JSON responses.

---

## Key Features

- **Security**: Hardened with `helmet`, strict `cors` policies, rate limiting, and input validation via `zod`.
- **Database**: PostgreSQL managed by Prisma ORM with auto-generated migrations.
- **Observability**:
  - **Prometheus**: Real-time metrics collection (System, DB, App).
  - **Loki**: Centralized log aggregation.
  - **Grafana**: Visual dashboards for monitoring health.
- **Documentation**: Auto-generated OpenAPI/Swagger spec, viewable via **Scalar UI**.
- **Containerization**: Fully Dockerized development and production environments.
- **Developer Experience**:
  - Hot-reloading (`nodemon` + `tsx`).
  - Strict Linting/Formatting (`eslint`, `prettier`).
  - Git Hooks (`husky`, `commitlint`).

---

## Technology Stack

- **Runtime**: Node.js (v22+)
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 16
- **ORM**: Prisma
- **Validation**: Zod
- **Testing**: Node.js Native Test Runner
- **Package Manager**: PNPM

---

## Project Structure

### Source Code (`src/`)

The core application logic is contained within `src`.

```text
src/
├── config/                 # Application configuration & ENV validation
├── core/                   # Framework foundation
│   ├── errors/             # Custom error types (AppError) & handlers
│   ├── logging/            # Winston logger setup
│   ├── monitoring/         # Prometheus metrics collectors (System, DB)
│   └── Context.ts          # Shared application context (Prisma, Events)
├── middlewares/            # Global Express middlewares (Auth, Metrics, Logging)
├── modules/                # Feature modules (Domain Driven Design)
│   └── Auth/               # (Example) Authentication module
├── types/                  # Global type definitions
├── utils/                  # Shared utilities and helpers
├── application.ts          # App server setup & wiring
└── server.ts               # Process entry point
```

### Infrastructure & Configuration

Important configuration and tooling outside the source directory.

```text
├── config/                 # Config files for external services
│   ├── dashy-config.yml    # Dashboard layout configuration
│   ├── loki-config.yaml    # Loki logging collector config
│   └── prometheus.yml      # Prometheus metrics scraping config
├── Docker/                 # Docker Compose setups
│   ├── docker-compose.yml              # Base monitoring stack (Grafana, Loki, etc)
│   ├── docker-compose.development.yml  # Dev environment (Hot-reload)
│   └── docker-compose.production.yaml  # Production-ready setup
├── prisma/                 # Database ORM
│   ├── migrations/         # SQL migration history
│   ├── schema.prisma       # Database schema definition
│   └── seed.ts             # Database seeding script
├── scripts/                # DevOps & Maintenance utilities
│   ├── check-config.ts     # Validates environment variables
│   └── db_backup.sh        # Automated database backup script
└── .github/                # CI/CD workflows and templates
```

---

## Getting Started

### Prerequisites

- **Node.js**: v22 or higher
- **Docker & Docker Compose**: For running infrastructure services
- **PNPM**: Recommended package manager

### 1. Installation

```bash
# Clone the repository
git clone https://github.com/CoderSwarup/node-backend-prod-starter.git
cd node-backend-prod-starter

# Install dependencies
pnpm install

# Setup environment variables
cp .env.example .env
```

### 2. Infrastructure Setup

Start external services (Postgres, Grafana, Loki, Prometheus) using Docker:

```bash
# Start development infrastructure
pnpm run docker:up
```

### 3. Database Migration

Initialize the database schema:

```bash
# Generate Prisma Client & Run Migrations
pnpm run setup
```

### 4. Running the Service

```bash
# Development mode (Hot-reload)
pnpm run dev

# Production build & run
pnpm run build
pnpm start
```

The server will start on port `8000` (default).

- **Health Check**: `http://localhost:8000/health`
- **Dashboard**: `http://localhost:8080` (via proxy)

---

## API Documentation

Interactive API documentation is generated automatically from code and OpenAPI specs.

- **Scalar UI**: `http://localhost:8000/reference`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

> **Note**: In production, documentation routes are protected via Basic Auth credentials defined in `.env`.

---

## Observability & Monitoring

The service includes a pre-configured monitoring stack available via Docker.

| Service        | Access URL              | Credentials (Default) |
| -------------- | ----------------------- | --------------------- |
| **Grafana**    | `http://localhost:3000` | `admin` / `admin`     |
| **Prometheus** | `http://localhost:9090` | -                     |
| **Dashy**      | `http://localhost:8080` | -                     |

**Key Metrics Tracked**:

- HTTP Request Duration & Throughput
- Database Query Performance
- System Resource Usage (CPU/Memory)
- Error Rates by Status Code

---

## Development Workflow

### Creating a New Module

1. Create a new folder in `src/modules/[ModuleName]`.
2. Extend `BaseModule` to define your module's lifecycle.
3. Implement `Controller` and `Service` classes extending `BaseController` and `BaseService`.
4. Register the module in `application.ts`.

### Code Quality & Testing

```bash
# Type Check
pnpm run type:check

# Format Code
pnpm run format:fix

# Run Tests
pnpm run test
```

### Git Workflow

We use **Conventional Commits**. All commit messages are linted by Husky before pushing.

- `feat: Add new auth strategy`
- `fix: Resolve database connection timeout`
- `chore: Update dependencies`

---

## Production Considerations

1. **Environment Variables**: Ensure all secrets in `.env.production` are set securely.
2. **Process Management**: Use `PM2` or `Docker` for process resilience.
   ```bash
   pnpm run pm2:start
   ```
3. **Database**: Run `pnpm run db:migrate:prod` to apply migrations safely.
4. **Security**:
   - Ensure `NODE_ENV=PRODUCTION` is set to enable strict rate limiting and security headers.
   - Rotate `JWT_SECRET` and `APP_SECRET` regularly.

---

## 🤝 Contributing

Contributions are welcome! Please read the [Contributing Guidelines](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

## ❤️ Love & Support

If you find this project useful, please consider starring the repository and sharing it with the community.

**Maintained by:**
**Swarup Bhise**
📧 [contact.swarupbhise@gmail.com](mailto:contact.swarupbhise@gmail.com)
