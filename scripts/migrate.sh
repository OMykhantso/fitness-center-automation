#!/bin/bash

# This script is used for database migration tasks.

# Navigate to the backend directory
cd backend

# Run Prisma migrations
npx prisma migrate deploy

# Seed the database with initial data
npx ts-node src/db/seed.ts

echo "Database migration and seeding completed."