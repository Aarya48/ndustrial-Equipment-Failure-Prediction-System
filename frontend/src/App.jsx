import { useState } from "react";
import axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const API_BASE = "https://ndustrial-equipment-failure-prediction.onrender.com/";

function App() {
  // User Input Form State
  const [formData, setFormData] = useState({
    Type: "L",
    air_temperature: 298.1,
    process_temperature: 308.6,
    rotational_speed: 1551,
    torque: 42.8,
    tool_wear: 0,
  });

  // Latest Prediction & Tested Inputs History
  const [latestResult, setLatestResult] = useState(null);
  const [testHistory, setTestHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "Type" ? value : parseFloat(value) || 0,
    }));
  };

  // Quick Sample Fillers (for easy testing)
  const fillSample = (type) => {
    if (type === "healthy") {
      setFormData({
        Type: "M",
        air_temperature: 298.1,
        process_temperature: 308.6,
        rotational_speed: 1551,
        torque: 42.8,
        tool_wear: 15,
      });
    } else {
      setFormData({
        Type: "L",
        air_temperature: 302.5,
        process_temperature: 311.0,
        rotational_speed: 1320,
        torque: 65.5,
        tool_wear: 215,
      });
    }
  };

  // Submit User Data to FastAPI Backend
  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/predict`, formData);
      const prediction = res.data;

      // Combine user inputs + ML output
      const combined = {
        ...formData,
        ...prediction,
        testNumber: `Test #${testHistory.length + 1}`,
      };

      setLatestResult(combined);
      setTestHistory((prev) => [...prev, combined]);
    } catch (err) {
      console.error("Prediction error:", err);
      alert("Backend server se connection nahi ho paaya! Check karein ki uvicorn chal raha hai.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="header">
        <div>
          <h1>Industrial Equipment Failure Prediction System</h1>
          <p>Enter machine sensor parameters below to predict failure risk & diagnostics</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="stream-btn"
            style={{ background: "#059669" }}
            onClick={() => fillSample("healthy")}
          >
            Sample: Healthy
          </button>
          <button
            type="button"
            className="stream-btn stop"
            onClick={() => fillSample("critical")}
          >
            Sample: Faulty
          </button>
        </div>
      </div>

      {/* Status Alert Banner (Appears after user submits) */}
      {latestResult && (
        <div className={`alert-banner alert-${latestResult.status}`}>
          <span>
            Diagnostics (Type {latestResult.Type}): {latestResult.alert_reason}
          </span>
          <span>
            Status: {latestResult.status.toUpperCase()} ({latestResult.failure_probability}% Failure Risk)
          </span>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Air Temperature</span>
          <h2>{latestResult ? `${latestResult.air_temperature} K` : "--"}</h2>
        </div>
        <div className="kpi-card">
          <span>Process Temperature</span>
          <h2>{latestResult ? `${latestResult.process_temperature} K` : "--"}</h2>
        </div>
        <div className="kpi-card">
          <span>Rotational Speed</span>
          <h2>{latestResult ? `${latestResult.rotational_speed} rpm` : "--"}</h2>
        </div>
        <div className="kpi-card">
          <span>Torque</span>
          <h2>{latestResult ? `${latestResult.torque} Nm` : "--"}</h2>
        </div>
        <div className="kpi-card">
          <span>Tool Wear</span>
          <h2>{latestResult ? `${latestResult.tool_wear} min` : "--"}</h2>
        </div>
        <div className="kpi-card">
          <span>Predicted Failure Risk</span>
          <h2>{latestResult ? `${latestResult.failure_probability}%` : "--"}</h2>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="main-grid">
        {/* Left: User Input Form */}
        <div className="panel">
          <h3>Enter Machine Sensor Readings</h3>
          <form onSubmit={handlePredict}>
            <div className="form-group">
              <label>Machine Quality Type</label>
              <select name="Type" value={formData.Type} onChange={handleChange}>
                <option value="L">L (Low Quality Variant)</option>
                <option value="M">M (Medium Quality Variant)</option>
                <option value="H">H (High Quality Variant)</option>
              </select>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Air Temperature [K]</label>
                <input
                  type="number"
                  step="0.1"
                  name="air_temperature"
                  value={formData.air_temperature}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Process Temperature [K]</label>
                <input
                  type="number"
                  step="0.1"
                  name="process_temperature"
                  value={formData.process_temperature}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Rotational Speed [rpm]</label>
                <input
                  type="number"
                  step="1"
                  name="rotational_speed"
                  value={formData.rotational_speed}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Torque [Nm]</label>
                <input
                  type="number"
                  step="0.1"
                  name="torque"
                  value={formData.torque}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Tool Wear [min]</label>
              <input
                type="number"
                step="1"
                name="tool_wear"
                value={formData.tool_wear}
                onChange={handleChange}
                required
              />
            </div>

            <button type="submit" className="predict-btn" disabled={loading}>
              {loading ? "Running ML Model..." : "Predict Machine Health"}
            </button>
          </form>
        </div>

        {/* Right: Prediction History Comparison Chart */}
        <div className="panel">
          <h3>Your Tested Inputs Comparison (Torque vs Failure Risk %)</h3>
          {testHistory.length === 0 ? (
            <p style={{ color: "#94a3b8", padding: "80px 20px", textAlign: "center" }}>
              Enter sensor readings on the left and click <strong>"Predict Machine Health"</strong> to see results and comparison charts here.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={310}>
              <LineChart data={testHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="testNumber" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="torque"
                  name="Torque (Nm)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="failure_probability"
                  name="Failure Risk (%)"
                  stroke="#f43f5e"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
