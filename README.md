# Historical Currency Exchange Rate Visualization.
Historical Currency Visualization: A React/Node app displaying 2022-2025 currency exchange rates. Features include candlestick charts, 20-day SMA, Bollinger Bands, custom range selection, and CSV download.

### ⚙️ Prerequisites

* **XAMPP** (or equivalent environment with Apache and MySQL)
* **Node.js** and **npm**

---

## 🚀 Getting Started

### 1. Database Setup 🛠️

* Ensure **XAMPP** is running (Apache and MySQL services).
* Create a **MySQL database** named `currency_db`.
* **Import** the `exchange_rates` table into the `currency_db` from its corresponding **CSV file** using a tool like **phpMyAdmin** (accessible via XAMPP).

### 2. Dependency Installation 📦

Open your terminal and follow these steps:

#### Backend
1.  Navigate to the `simple-currency-dashboard/backend` directory.
2.  Run the following command to install required Node.js libraries:
    ```bash
    npm install express mysql2 dotenv cors csv-parser socket.io
    ```

#### Frontend
1.  Navigate to the `simple-currency-dashboard/frontend` directory.
2.  Run the following commands to install core and additional libraries:
    ```bash
    npm install
    npm install d3 axios framer-motion socket.io-client
    ```

### 3. Environment Configuration

* In the `simple-currency-dashboard/backend` directory, create a `.env` file and configure your database connection settings (e.g., `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE=currency_db`).

### 4. Running the Application ▶️

You will need two separate terminal windows for the frontend and backend.

<img width="690" height="112" alt="image" src="https://github.com/user-attachments/assets/002e091c-b517-438d-82ea-1cc3e40d8257" />


3.  **Access the Web App:** A URL (e.g., `http://localhost:5173`) will be displayed in the frontend terminal. Open this URL in your browser to view the application.
