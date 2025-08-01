# Cognitive Workload Assessment API

This project provides a FastAPI-based web service for assessing cognitive workload using physiological and psychological data. It uses a machine learning model and a Bayesian network to perform the analysis.

## Features

- Accepts filtered RR, HR, GSR, and temperature time-series data
- Uses user psychological profile and physiological features
- Predicts workload level using ML and Bayesian inference
- Includes a simulation endpoint for testing

## Create and activate a virtual environment

On macOS/Linux:

```
python3 -m venv venv
source venv/bin/activate
```
On Windows:

```
python -m venv venv
venv\Scripts\activate
```

## Install dependencies
```
pip install -r requirements.txt
```

## Run the app using uvicorn
```
uvicorn main:app --reload
```

## Access the API 

Swagger UI: http://127.0.0.1:8000/docs

## Models

The models are available as file in the `models` directory