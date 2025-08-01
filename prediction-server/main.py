# ------------------------------------------------------------------------------
# Cognitive Workload Assessment API
#
# RESTful service for analyzing physiological and psychological data to assess
# cognitive workload using machine learning and Bayesian inference.
#
# Author: [Your Name]
# ------------------------------------------------------------------------------

from datetime import date
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List
import joblib
import pandas as pd
import pyagrum as gum
import feature_extraction as fe

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model_data = joblib.load("models/models.joblib")
model_ml = model_data["model"]
scaler = model_data["scaler"]

bn = gum.loadBN("models/bn_model.bif")
ie = gum.LazyPropagation(bn)


class Measurements(BaseModel):
    rr_filter: List[float] = Field(..., min_items=1)
    gsr_filter: List[float] = Field(..., min_items=1)
    temperature_filter: List[float] = Field(..., min_items=1)
    hr_filter: List[float] = Field(..., min_items=1)


class UserProfile(BaseModel):
    gentleness: int
    fairness: int
    greed_avoidance: int
    modesty: int
    sincerity: int
    liveliness: int
    sociability: int
    social_boldness: int
    openess: int
    dependence: int
    diligence: int
    prudence: int
    flexibility: int
    patience: int
    birthdate: date
    sex: int


class RequestBody(BaseModel):
    measurements: Measurements
    user_profile: UserProfile


def calculate_age(birthdate: date) -> int:
    today = date.today()
    return today.year - birthdate.year - ((today.month, today.day) < (birthdate.month, birthdate.day))


def age_to_range(age: int) -> int:
    if 18 <= age <= 24:
        return 1
    elif 25 <= age <= 34:
        return 2
    elif 35 <= age <= 64:
        return 3
    else:
        raise ValueError("Age not supported for workload analysis")


@app.post("/analyze")
async def analyze_data(body: RequestBody):
    """
    Analyze user data to assess cognitive workload.

    Uses sensor data and user profile to predict workload level
    with a machine learning model and Bayesian inference.

    Returns:
        A dictionary with the workload assessment result (0 or 1).
    """
    m = body.measurements

    # Validate length of signal arrays
    expected_length = 11
    signal_fields = {
        "rr_filter": m.rr_filter,
        "gsr_filter": m.gsr_filter,
        "temperature_filter": m.temperature_filter,
        "hr_filter": m.hr_filter,
    }

    for name, values in signal_fields.items():
        if len(values) != expected_length:
            raise HTTPException(
                status_code=400,
                detail=f"{name} must contain exactly {expected_length} items, but got {len(values)}"
            )

    df_slice = pd.DataFrame(signal_fields)

    features = fe.extract_all_features(df_slice)
    scaled, _ = fe.combine_and_standardize(features, scaler=scaler)
    X_test = scaled.drop('rr_sd1', axis=1)
    y_pred = model_ml.predict(X_test)
    workload_marker = int(y_pred[0])

    # Age calculation
    try:
        age = calculate_age(body.user_profile.birthdate)
        age_range = age_to_range(age)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Manually build evidence dict
    up = body.user_profile
    evs = {
        "gentleness": up.gentleness,
        "fairness": up.fairness,
        "greed_avoidance": up.greed_avoidance,
        "modesty": up.modesty,
        "sincerity": up.sincerity,
        "liveliness": up.liveliness,
        "sociability": up.sociability,
        "social_boldness": up.social_boldness,
        "openess": up.openess,
        "dependence": up.dependence,
        "diligence": up.diligence,
        "prudence": up.prudence,
        "flexibility": up.flexibility,
        "patience": up.patience,
        "Sex": up.sex,
        "Age": age_range,
        "Physiological_workload_markers": workload_marker,
    }

    # Run inference
    ie.setEvidence(evs)
    ie.makeInference()
    posterior = ie.posterior("Workload")
    load_prob = float(posterior[1])

    return {
        "load_assessment": int(load_prob > 0.5)
    }

counter = 0


@app.post("/simulation")
async def analyze_data2(body: RequestBody):
    """
    Simulate workload analysis for testing. Changes result every 25 request.

    Returns:
        A dictionary with a simulated workload result (0 or 1).
    """

    global counter
    counter = (counter + 1) % 50

    return {
        "load_assessment": int(counter > 25)
    }

@app.post("/wrong-response")
async def analyze_data3(body: RequestBody):
    """
    Simulate workload analysis for testing. Response is in the wrong format

    Returns:
        A dictionary with a simulated workload result (0 or 1).
    """
    return {
        "result": 0
    }
    

# These models and route is used to test flexibility of the system, with different request body
    
class MeasurementsAlt(BaseModel):
    rr_filter: List[float] = Field(..., min_items=1)
    gsr_filter: List[float] = Field(..., min_items=1)
    temperature_filter: List[float] = Field(..., min_items=1)
    hr: List[float] = Field(..., min_items=1) # Changed to hr for testing purpose


class UserProfileAlt(BaseModel):
    gentleness: int
    fairness: int
    greed_avoidance: int
    modesty: int
    sincerity: int
    liveliness: int
    sociability: int
    social_boldness: int
    openess: int
    dependence: int
    diligence: int
    prudence: int
    flexibility: int
    patience: int
    birthday: date # Changed to birthday for testing purpose
    sex: int


class RequestBodyAlt(BaseModel):
    measurements: MeasurementsAlt
    user_profile: UserProfileAlt


@app.post("/analyze-alt")
async def analyze_data4(body: RequestBodyAlt):
    """
    Simulates the user the analysis, but with an alternative request body for testing purpose

        Returns:
        A dictionary with a simulated workload result (0 or 1).
    """
    
    return {
        "load_assessment": 0
    }
