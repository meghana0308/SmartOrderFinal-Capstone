# 🚀 Smart Order System - Setup Guide

This guide covers the complete setup process for the Smart Order System (Backend API + Angular Frontend). Follow these steps to get the project running.

## 📋 Prerequisites

Ensure you have the following installed on your machine:
*   [**.NET 9.0 SDK**](https://dotnet.microsoft.com/download/dotnet/9.0)
*   [**Node.js (LTS)**](https://nodejs.org/) (Version 18+ recommended)
*   **SQL Server** (LocalDB or SQL Server Developer Edition)
*   **VS Code** or **Visual Studio 2022**

---

## 🛠️ 1. Backend Setup (.NET API)

### A. Configuration
1.  Navigate to the `SmartOrder.API` folder.
2.  Open `appsettings.json` and verify the database connection string:
    ```json
    "ConnectionStrings": {
      "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=SmartOrderDb;Trusted_Connection=True;TrustServerCertificate=True"
    }
    ```
    *Note: If you are using a specific SQL Instance, update the `Server` part of the string.*

### B. Database Migration & Seeding
Run the following commands in the terminal (inside `SmartOrder.API`):

1.  **Apply Migrations**:
    ```powershell
    dotnet ef database update
    ```
    *This will create the database `SmartOrderDb` and seed the default users/roles.*

2.  **Run the API**:
    ```powershell
    dotnet watch run
    ```
    * The API will start at `https://localhost:7267` (or similar port).
    * Swagger UI should open automatically at `https://localhost:7267/index.html`.

---

## 💻 2. Frontend Setup (Angular)

### A. Installation
1.  Open a new terminal and navigate to the `frontend/smart-order-ui` folder.
2.  Install dependencies:
    ```powershell
    npm install
    ```

### B. Run Development Server
1.  Start the application:
    ```powershell
    npm start
    ```
2.  Open your browser and navigate to:
    *   **[http://localhost:4200](http://localhost:4200)**

---

## 🔑 3. Default Login Credentials

The system comes pre-seeded with these accounts for testing. **Password for all accounts is listed below.**

| Role | Email | Password |
| :--- | :--- | :--- |
| **System Admin** | `admin@gmail.com` | `Admin@123` |
| **Customer** | `customer1@example.com` | `Password123!` |
| **Sales Executive** | `sales@gmail.com` | `Sales@123` |
| **Finance Officer** | `finance@gmail.com` | `Finance@123` |
| **Main Warehouse Manager** | `warehouse@gmail.com` | `Warehouse@123` |
| **North Warehouse Manager** | `warehouse.north@gmail.com` | `Warehouse@123` |
| **South Warehouse Manager** | `warehouse.south@gmail.com` | `Warehouse@123` |

---

## ⚠️ Troubleshooting

*   **CORS Errors**: If the frontend cannot talk to the backend, ensure the API is running and `dotnet run` output shows `Now listening on: https://localhost:7267`.
*   **Database Config**: If `dotnet ef` fails, ensure you have the tool installed:
    ```powershell
    dotnet tool install --global dotnet-ef
    ```
*   **Port Conflicts**: If port 4200 is busy, use `ng serve --port 4201`.

---

## 🧪 Quick Test Flow
1.  Login as **Admin** (`admin@gmail.com`).
2.  Go to **Warehouses** in the sidebar → Create a new Warehouse.
3.  Logout and login as **Sales Executive** (`sales@gmail.com`).
4.  Go to **Create Order** → Select a user and place an order.
5.  Login as **Customer** (`customer1@example.com`) to see the order in "My Orders".
