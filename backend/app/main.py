import os
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.schemas import PredictionOutput, SensorInput

app = FastAPI(title="Predictive Maintenance API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = os.path.join("model", "prediction.joblib")
DATA_PATH = os.path.join("data", "ai4i2020-selected-columns.csv")

model = joblib.load(MODEL_PATH)
df = pd.read_csv(DATA_PATH)
stream_index = 0

def run_prediction(
    Type: str,
    air_temp: float,
    proc_temp: float,
    rpm: float,
    torque: float,
    tool_wear: float,
):
    power = torque * (rpm * 2 * np.pi / 60)
    temp_diff = proc_temp - air_temp

    input_df = pd.DataFrame([{
        "Type": Type,
        "Air temperature [K]": air_temp,
        "Process temperature [K]": proc_temp,
        "Rotational speed [rpm]": rpm,
        "Torque [Nm]": torque,
        "Tool wear [min]": tool_wear,
        "power": power,
        "Temp_diff_K": temp_diff,
    }])

    pred = int(model.predict(input_df)[0])
    prob = round(float(model.predict_proba(input_df)[0][1]) * 100, 2)

    if pred == 1 or prob >= 60:
        status = "Critical"
        if temp_diff < 8.6 and rpm < 1380:
            reason = "Heat Dissipation Risk (Low Cooling)"
        elif power < 3500 or power > 9000:
            reason = "Power Anomaly (Voltage/Torque Spike)"
        elif tool_wear > 200:
            reason = "High Tool Wear / Overstrain"
        else:
            reason = "High Failure Probability Detected"
    elif prob >= 30:
        status = "Warning"
        reason = "Elevated Sensor Stress - Monitor Closely"
    else:
        status = "Healthy"
        reason = "All Parameters Normal"

    return {
        "machine_failure": pred,
        "failure_probability": prob,
        "status": status,
        "alert_reason": reason,
        "power": round(power, 2),
        "temp_diff": round(temp_diff, 2),
    }

@app.post("/predict", response_model=PredictionOutput)
def predict_failure(data: SensorInput):
    return run_prediction(
        data.Type,
        data.air_temperature,
        data.process_temperature,
        data.rotational_speed,
        data.torque,
        data.tool_wear,
    )

@app.get("/stream-next")
def get_next_sensor_reading():
    global stream_index
    row = df.iloc[stream_index]
    stream_index = (stream_index + 1) % len(df)

    result = run_prediction(
        str(row["Type"]),
        float(row["Air temperature [K]"]),
        float(row["Process temperature [K]"]),
        float(row["Rotational speed [rpm]"]),
        float(row["Torque [Nm]"]),
        float(row["Tool wear [min]"]),
    )

    return {
        "udi": int(row["UDI"]),
        "product_id": str(row["Product ID"]),
        "type": str(row["Type"]),
        "air_temperature": float(row["Air temperature [K]"]),
        "process_temperature": float(row["Process temperature [K]"]),
        "rotational_speed": float(row["Rotational speed [rpm]"]),
        "torque": float(row["Torque [Nm]"]),
        "tool_wear": float(row["Tool wear [min]"]),
        **result,
    }
