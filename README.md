# Agentic AI for Maritime Freight Pricing and Route Optimization

## Project Overview

The **Agentic AI for Maritime Freight Pricing and Route Optimization** system is an intelligent web application designed to simplify maritime freight planning by automating route selection, freight cost calculation, and profit margin analysis.

The application uses multiple specialized AI agents to analyze shipment details, evaluate available shipping routes, calculate freight costs, and determine suitable selling prices. It provides customers with a platform to request freight quotations and enables administrators to review requests, manage quotations, and monitor shipment progress.

The system is developed using **FastAPI** for the backend and **React.js with Vite** for the frontend.

## Key Features

### 1. Intelligent Route Optimization
- Accepts shipment origin, destination, cargo type, and container quantity.
- Evaluates available maritime shipping routes.
- Analyzes route distance, transit duration, and transshipment details.
- Recommends suitable routes based on route evaluation scores.

### 2. Automated Freight Pricing
- Calculates the base freight cost.
- Considers fuel surcharges, port charges, and risk surcharges.
- Applies demand-based pricing adjustments.
- Generates an estimated operating cost.

### 3. Profit Margin Analysis
- Calculates the selling price based on the target profit margin.
- Determines the expected profit.
- Helps administrators evaluate pricing decisions.

### 4. Customer Portal
- Customer registration and login.
- Submit freight quotation requests.
- View quotation details and status.
- Accept or reject received quotations.
- Track shipment progress.

### 5. Admin Dashboard
- View overall business performance.
- Monitor quotation requests and their statuses.
- Analyze shipping routes and freight prices.
- Review customer quotation requests.
- Send final quotations with additional charges and notes.
- Monitor shipment progress and business analytics.

## Agent Architecture

The application consists of three specialized agents:

### Route Agent
Analyzes shipment information and evaluates available shipping routes using route-related data such as distance, transit days, transshipments, and base freight cost.

### Pricing Agent
Calculates the freight operating cost by considering base freight, fuel surcharge, port charges, demand factors, and risk surcharge.

### Margin Agent
Determines the final selling price and estimated profit using the operating cost and target profit margin.

These agents work together through the FastAPI backend to generate an integrated freight analysis.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Python, FastAPI |
| Data Processing | Pandas |
| API Testing | Swagger UI |
| Data Storage | CSV, JSON |
| Development Tools | Visual Studio Code, Git, GitHub |

## Project Structure

```text
Agentic_AI_Maritime/
│
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   │   ├── route_agent.py
│   │   │   ├── pricing_agent.py
│   │   │   └── margin_agent.py
│   │   │
│   │   ├── data/
│   │   │   ├── routes.csv
│   │   │   ├── pricing.csv
│   │   │   └── quotations.json
│   │   │
│   │   ├── services/
│   │   │   └── quotation_service.py
│   │   │
│   │   └── models.py
│   │
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
├── package.json
├── package-lock.json
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure the following software is installed:

- Python 3.10 or later
- Node.js and npm
- Visual Studio Code
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/harshini0709/Agentic-AI-for-Maritime-Freight-Pricing-and-Route-Optimization.git
```

Navigate to the project directory:

```bash
cd Agentic-AI-for-Maritime-Freight-Pricing-and-Route-Optimization
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment on Windows:

```bash
.venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
python -m uvicorn main:app --reload
```

The backend server will run at:

```text
http://127.0.0.1:8000
```

Access the interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

The frontend application will be available at:

```text
http://localhost:5173
```

## Application Workflow

1. The customer logs into the application.
2. The customer enters shipment details, including origin, destination, cargo type, and container quantity.
3. The Route Agent analyzes available routes and identifies suitable options.
4. The Pricing Agent calculates the estimated freight operating cost.
5. The Margin Agent determines the selling price and expected profit.
6. The customer submits a quotation request.
7. The administrator reviews the request and prepares the final quotation.
8. The administrator sends the quotation to the customer.
9. The customer accepts or rejects the quotation.
10. Shipment progress can be updated and monitored through the application.

## API Endpoints

The backend provides REST APIs for route analysis and quotation management.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/routes/analyze` | Analyze routes, pricing, and profit margins |
| GET | `/api/quotations` | Retrieve quotation records |
| PATCH | `/api/quotations/{quotation_id}/review` | Review a quotation |
| PATCH | `/api/quotations/{quotation_id}/send` | Send the final quotation |
| PATCH | `/api/quotations/{quotation_id}/response` | Record the customer's response |
| PATCH | `/api/quotations/{quotation_id}/shipment` | Update shipment status |

For complete request and response details, refer to the Swagger documentation at `/docs`.

## Future Enhancements

- Integration with real-time maritime shipping and port data.
- Machine learning-based freight price prediction.
- Advanced AI-driven route recommendations.
- Weather and maritime risk analysis.
- Integration with live vessel tracking systems.
- Cloud deployment and scalable database integration.

## Project Objective

The main objective of this project is to develop an intelligent maritime freight management system that improves route selection, automates freight pricing, supports profit margin analysis, and simplifies quotation management through a multi-agent architecture.

---

**Project Title:** Agentic AI for Maritime Freight Pricing and Route Optimization

**Development Stack:** React.js, FastAPI, Python, Pandas

**Repository:** [GitHub - Agentic AI for Maritime Freight Pricing and Route Optimization](https://github.com/harshini0709/Agentic-AI-for-Maritime-Freight-Pricing-and-Route-Optimization)