# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-06-20

### Added
- Initial release of TaskFlow API.
- User registration and login with bcrypt password hashing.
- JWT access token and refresh token rotation.
- Role-based access control with `user` and `admin` roles.
- CRUD operations for tasks with pagination, filtering and sorting.
- PostgreSQL database schema managed with Drizzle ORM.
- Redis integration for refresh token revocation and rate limiting.
- OpenAPI/Swagger documentation at `/documentation`.
- Docker and Docker Compose setup.
- GitHub Actions CI/CD pipeline with lint, type-check, migrations, tests and build.
- Integration test suite using Vitest and Fastify injection.
