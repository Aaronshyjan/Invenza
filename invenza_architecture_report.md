# Invenza: Comprehensive Architecture & Technical Report

## 1. Executive Summary
**Invenza** is an advanced AI-powered Demand Forecasting and Inventory Optimization platform. Designed for retail and supply chain managers, the system mitigates stockout risks, optimizes replenishment orders, and provides a conversational AI agent for complex decision-support—all grounded in live data.

---

## 2. System Architecture

The application is built on a modern, decoupled client-server architecture consisting of a React-based presentation layer, a Python-based analytical backend, a relational database, and an autonomous AI agent network.

```mermaid
graph TD
    %% Define Styles
    classDef frontend fill:#0f172a,stroke:#2dd4bf,stroke-width:2px,color:#fff;
    classDef backend fill:#1e293b,stroke:#3b82f6,stroke-width:2px,color:#fff;
    classDef database fill:#022c22,stroke:#10b981,stroke-width:2px,color:#fff;
    classDef aiLayer fill:#312e81,stroke:#8b5cf6,stroke-width:2px,color:#fff;

    %% Frontend Layer
    subgraph Client ["Client (Frontend)"]
        UI[React + Vite UI]:::frontend
        AgentConsole[AI Agent Console]:::frontend
    end

    %% Backend Layer
    subgraph Server ["Server (Backend)"]
        API[Flask REST API]:::backend
        ML[LightGBM Forecaster]:::backend
        OPT[OR-Tools Optimizer]:::backend
    end

    %% Database Layer
    subgraph Data ["Data Persistence"]
        PG[(PostgreSQL DB)]:::database
        PC[(Pinecone Vector DB)]:::database
    end

    %% AI Layer
    subgraph Agentic_AI ["AI Layer (LangGraph)"]
        LG[LangGraph Orchestrator]:::aiLayer
        LLM{Gemini LLM}:::aiLayer
        MCP[MCP Tools Bridge]:::aiLayer
    end

    %% Connections
    UI <-->|HTTP / JSON| API
    AgentConsole <-->|Agent Queries| LG

    API <-->|SQL Queries| PG
    API <--> ML
    API <--> OPT
    
    LG <--> LLM
    LG <-->|RAG Search| PC
    LG <--> MCP
    MCP <-->|Live SQL Reads| PG
```

---

## 3. How It Works (Data Flow)

1. **User Interaction:** The user accesses the Dashboard to view inventory risks. The React frontend requests data from the Flask API.
2. **Predictive Analytics:** The Flask API queries the PostgreSQL database for historical sales data. It passes this data to the **LightGBM** machine learning model to generate a 14-day demand forecast.
3. **Constrained Optimization:** Based on the forecast, lead times, and holding costs, **Google OR-Tools** runs a constrained optimization problem to determine the exact optimal reorder quantity.
4. **Agentic Decision Support:** If the user asks a complex question in the AI Console (e.g., *"Why order 50 units?"*), the **LangGraph** orchestrator takes over:
   - It queries **Pinecone** to fetch relevant supply chain policies.
   - It uses **MCP (Model Context Protocol) Tools** to dynamically run SQL queries on the live PostgreSQL database.
   - It synthesizes this data using the **Gemini LLM** to provide a deterministic, mathematically grounded answer back to the user.

---

## 4. Technology Stack & Justification

When architecting Invenza, specific technologies were chosen over alternatives to handle the heavy mathematical and AI-driven nature of the platform.

### Frontend: React + Vite + Tailwind CSS v4
- **Why this stack?** We chose **React** for its highly modular component ecosystem, making complex UI states (like the Agent Console) manageable. **Vite** was chosen over Create React App or Webpack because it provides near-instant Hot Module Replacement (HMR) and significantly faster build times. **Tailwind CSS** enables rapid prototyping of premium, glassmorphic, dark-mode designs without bloated external CSS files.
- **Why not alternatives?** Angular is too heavy and opinionated for rapid iteration. A traditional templated frontend (like Jinja2) would not support the dynamic, highly reactive nature of the AI Agent graph visualization.

### Backend: Python + Flask
- **Why this stack?** Python is the undisputed king of data science. **Flask** is a lightweight, unopinionated micro-framework that excels at serving APIs.
- **Why not alternatives?** We explicitly avoided Node.js, Ruby, or Go for the backend because they lack native, highly optimized support for machine learning libraries (`pandas`, `numpy`, `lightgbm`, `shap`, `or-tools`). Building this in Node.js would require fragile inter-process communication with Python scripts. We chose Flask over Django because we didn't need Django's monolithic architecture and heavy ORM for this specific AI-driven API layer.

### Database: PostgreSQL
- **Why this stack?** **PostgreSQL** is the most advanced open-source relational database. Retail data (Products, Stores, Inventory, Sales) is inherently relational and structured. PostgreSQL guarantees ACID compliance, ensuring inventory numbers are never corrupted.
- **Why not alternatives?** A NoSQL database like MongoDB would be a poor fit here, as performing complex joins (e.g., linking daily sales to product metadata to store locations) is inefficient in document stores. 

### AI Layer: LangGraph + Gemini + Pinecone + MCP
- **Why this stack?** 
  - **LangGraph:** Chosen over standard LangChain chains because it allows for *cyclic, stateful, and deterministic* agent workflows. It ensures the agent executes math tools in a specific order before answering.
  - **Gemini:** Provides state-of-the-art reasoning and large context windows required for analyzing massive data payloads.
  - **Pinecone:** A serverless vector database used for ultra-fast RAG (Retrieval-Augmented Generation) on unstructured policy documents.
  - **MCP (Model Context Protocol):** A modern standard that allows the LLM to securely execute highly specific backend Python functions (tools) against the live database, ensuring the AI's answers are not hallucinated but mathematically calculated.

---

## 5. Conclusion
By heavily separating concerns—using React for interactivity, Python for heavy mathematical lifting, PostgreSQL for structured data, and LangGraph for autonomous AI reasoning—Invenza is built to scale gracefully. The tech stack prioritizes analytical power and deterministic AI, ensuring that supply chain managers can trust the recommendations generated by the system.
