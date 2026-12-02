from pydantic import BaseModel

class SensorInput(BaseModel):
    Type: str
    air_temperature: float
    process_temperature: float
    rotational_speed: float
    torque: float
    tool_wear: float

class PredictionOutput(BaseModel):
    machine_failure: int
    failure_probability: float
    status: str
    alert_reason: str
