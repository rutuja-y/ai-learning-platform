# Project Structure

## Frontend

Technology: Next.js + TypeScript

Location: frontend/

All frontend development will happen inside this directory.

## Backend

Technology: Python + FastAPI

Location: backend/

All backend development will happen inside this directory.

## Documentation

Location: docs/

Shared project documentation, setup instructions and architecture decisions.

## Git Branches

main:
Stable project code.

develop:
Shared integration branch.

feature/\*:
Individual module development branches.

## Team Workflow

1. Pull the latest develop branch.
2. Create your feature branch from develop.
3. Implement your assigned module.
4. Test your changes.
5. Push your feature branch.
6. Create a Pull Request into develop.
7. Merge after review.
