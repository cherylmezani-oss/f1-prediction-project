from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import pandas as pd
import shap

app = FastAPI(title="F1 Prediction API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modèles chargés une seule fois au démarrage
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "..", "models")

model_top10 = joblib.load(os.path.join(MODELS_DIR, "rf_is_top10.pkl"))
model_podium = joblib.load(os.path.join(MODELS_DIR, "rf_is_podium.pkl"))
model_winner = joblib.load(os.path.join(MODELS_DIR, "rf_is_winner.pkl"))

# On crée l'explainer SHAP UNE SEULE FOIS au démarrage (pas à chaque requête,
# c'est un calcul un peu coûteux à initialiser)
explainer_top10 = shap.TreeExplainer(model_top10)

FEATURES = ["grid", "driver_age", "driver_recent_form", "constructor_recent_form"]

class PredictionInput(BaseModel):
    grid: int
    driver_age: float
    driver_recent_form: float
    constructor_recent_form: float

@app.get("/")
def home():
    return {"message": "F1 Prediction API is running"}

@app.post("/predict")
def predict(data: PredictionInput):
    X_new = pd.DataFrame([{
        "grid": data.grid,
        "driver_age": data.driver_age,
        "driver_recent_form": data.driver_recent_form,
        "constructor_recent_form": data.constructor_recent_form
    }])

    proba_top10 = model_top10.predict_proba(X_new)[0][1]
    proba_podium = model_podium.predict_proba(X_new)[0][1]
    proba_winner = model_winner.predict_proba(X_new)[0][1]

    # Calcul SHAP pour CETTE prédiction précise, sur le modèle is_top10
    shap_values = explainer_top10.shap_values(X_new)
    # Même format qu'on avait vu dans le notebook : (n_lignes, n_features, n_classes)
    shap_for_class1 = shap_values[0, :, 1]  # 1ère (seule) ligne, toutes features, classe "top10"

    # On associe chaque valeur SHAP à son nom de feature
    explanation = [
        {"feature": FEATURES[i], "impact": round(float(shap_for_class1[i]), 4)}
        for i in range(len(FEATURES))
    ]

    return {
        "probability_top10": round(float(proba_top10), 3),
        "probability_podium": round(float(proba_podium), 3),
        "probability_winner": round(float(proba_winner), 3),
        "explanation": explanation
    }