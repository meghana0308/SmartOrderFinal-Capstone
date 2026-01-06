# SmartOrderFinal-Capstone
Successfully developed a full-stack Smart Order &amp; Inventory Management System that automates order processing, inventory tracking, and team coordination across multiple warehouses.
# 🚀 Smart Order System – Setup Guide

This guide covers the complete setup process for the Smart Order System (Backend API + Angular Frontend).
Follow these steps to get the project running locally.

---

## 📋 Prerequisites

Ensure you have the following installed on your machine:

- .NET 9.0 SDK
- Node.js (LTS) – Version 18+ recommended
- SQL Server (LocalDB or SQL Server Developer Edition)
- VS Code or Visual Studio 2022

---

## 🛠️ 1. Backend Setup (.NET API)

### A. Configuration

1. Navigate to the SmartOrder.API folder.
2. Open appsettings.json
3. Verify the database connection string:

"ConnectionStrings": {
  "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=SmartOrderDb;Trusted_Connection=True;TrustServerCertificate=True"
}

Note:
If you are using a specific SQL Server instance, update the Server part accordingly.

---

### B. Database Migration & Seeding

Run the following commands inside the SmartOrder.API folder.

Apply Migrations:

dotnet ef database update

This will:
- Create the database SmartOrderDb
- Seed default users and roles

Run the API:

dotnet watch run

API URL: https://localhost:7267
Swagger UI: https://localhost:7267/index.html

---

## 💻 2. Frontend Setup (Angular)

### A. Installation

1. Open a new terminal
2. Navigate to the frontend folder:

cd frontend/smart-order-ui

3. Install dependencies:

npm install

---

### B. Run Development Server

Start the Angular app:

npm start

Open your browser and navigate to:
http://localhost:4200

---

## 🔑 3. Default Login Credentials


System Admin -           admin@gmail.com            - Admin@123
Customer     -           customer1@example.com      - Password123!
Sales Executive -        sales@gmail.com            - Sales@123
Finance Officer -        finance@gmail.com          - Finance@123
Main Warehouse Manager - warehouse@gmail.com        - Warehouse@123
North Warehouse Manager - warehouse.north@gmail.com - Warehouse@123
South Warehouse Manager - warehouse.south@gmail.com - Warehouse@123

---

## ⚠️ Troubleshooting

CORS Errors:
Ensure the API is running and shows:
Now listening on: https://localhost:7267

Database Errors:
Install EF tool if missing:
dotnet tool install --global dotnet-ef

Port Conflicts:
ng serve --port 4201

---

## 🧪 Quick Test Flow

1. Login as Admin (admin@gmail.com)
2. Go to Warehouses → Create a new Warehouse
3. Logout
4. Login as Sales Executive (sales@gmail.com)
5. Create an order
6. Login as Customer (customer1@example.com)
7. Open My Orders to view the order

