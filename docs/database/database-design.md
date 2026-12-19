
# Motorcycle Showroom & Recondition Evaluation System

## 1. Project Overview

The system supports two showroom operations:

- Royal Enfield showroom: Management and sales of new Royal Enfield motorcycles.
- Recondition showroom: Management and sales of used motorcycles from multiple brands.

The system also supports motorcycle exchanges, mechanic inspections, repairs, spare parts, sales, and customer decision support.

## 2. Database Information

- Database Management System: MySQL
- Database Name: motorcycle_showroom
- Backend: Node.js and Express.js

## 3. Main Database Entities

The proposed database entities are:

1. Roles
2. Users
3. Customers
4. Motorcycle Brands
5. Motorcycle Models
6. Motorcycles
7. Inspections
8. Exchange Transactions
9. Repairs
10. Spare Parts
11. Sales
12. Valuations

Additional entities may be introduced when required during development.

## 4. User Management

The system uses two tables for authentication and role management.

### 4.1 Roles Table

Stores the available user roles.

| Field | Data Type | Description |
|---|---|---|
| role_id | INT, PK, AUTO_INCREMENT | Unique role ID |
| role_name | VARCHAR(50), UNIQUE | Role name |
| description | VARCHAR(255) | Role description |

Available roles:

- Admin
- Mechanic
- Customer

### 4.2 Users Table

Stores account and login information for all system users.

| Field | Data Type | Description |
|---|---|---|
| user_id | INT, PK, AUTO_INCREMENT | Unique user ID |
| role_id | INT, FK | References Roles table |
| full_name | VARCHAR(100) | User's full name |
| email | VARCHAR(100), UNIQUE | Login email |
| password_hash | VARCHAR(255) | Hashed password |
| phone | VARCHAR(20) | Contact number |
| status | ENUM | Active or inactive |
| created_at | TIMESTAMP | Account creation date |

### 4.3 Relationship

- One role can be assigned to multiple users.
- Each user has one primary role.
- Admin, Mechanic, and Customer accounts share the same Users table.

## 5. Motorcycle Brands and Models

### 5.1 Motorcycle Brands

Stores motorcycle brand information, such as Royal Enfield, Yamaha, Honda, Bajaj, and KTM.

### 5.2 Motorcycle Models

Stores motorcycle models and their associated brands.

Each model references one brand through a foreign key.

## 6. Database Development Status

Database design and implementation will continue feature by feature.

Tables will be documented and implemented alongside their corresponding system features.
