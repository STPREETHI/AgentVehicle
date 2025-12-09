# ProMaint AI - Intelligent Vehicle Health Monitoring

ProMaint AI is a next-generation predictive maintenance dashboard designed to monitor vehicle telemetry in real-time. Leveraging the power of Google's Gemini 2.5 Flash model, it analyzes sensor data to predict component failures before they happen, estimates repair costs, and provides an interactive AI mechanic assistant.

## 🚀 Features

*   **Real-time Telemetry Dashboard**: Monitor critical metrics like Engine Temperature, Oil Pressure, Battery Voltage, RPM, and Vibration levels with dynamic visualizations.
*   **AI-Powered Diagnostics**: Uses a Large Language Model (LLM) to analyze historical sensor trends and predict potential failures with probability assessments.
*   **Interactive AI Mechanic**: A context-aware chat interface where users can ask questions about their specific vehicle's health and get technical advice.
*   **Simulation Playground**: Inject faults (e.g., Overheating, Battery Drain) into the system to test the AI agent's reaction and alert protocols in real-time.
*   **Agent Neural Link**: A terminal-style log viewing the internal "thought process" and decision-making loop of the autonomous monitoring agent.
*   **Service History & Booking**: Track maintenance records and simulate booking appointments with local service centers.

## 🛠️ Tech Stack

*   **Frontend**: React 19, TypeScript
*   **Styling**: Tailwind CSS
*   **Visualization**: Recharts
*   **Icons**: Lucide React
*   **AI Integration**: Google GenAI SDK (Gemini 2.5 Flash)
*   **Build Tool**: Vite (implied standard for modern React)

## 📦 Installation & Setup

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/promaint-ai.git
    cd promaint-ai
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Environment Configuration**
    Create a `.env` file in the root directory and add your Google Gemini API key:
    ```env
    API_KEY=your_actual_api_key_here
    ```

4.  **Run the application**
    ```bash
    npm run dev
    ```

5.  **Build for production**
    ```bash
    npm run build
    ```

## 🎮 How to Use

1.  **Dashboard**: Observe the live data charts.
2.  **Simulation**: Use the "Simulation Playground" panel to inject an error (e.g., click "Overheat").
3.  **Observation**: Watch the "Agent Neural Link" detect the anomaly and trigger a Critical Alert.
4.  **AI Analysis**: Click "Run Scan" to get a detailed report from the LLM about the specific issue.
5.  **Chat**: Switch to the "AI Assistant" tab to ask "Why is my engine overheating?" and receive context-aware answers.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
