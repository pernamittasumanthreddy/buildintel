# BuildIntel Local ML Model Card

## Overview
BuildIntel executes all predictive analytics **locally** using Python (`pandas`, `numpy`, `scikit-learn`, `xgboost`, `joblib`) with **zero external or paid AI APIs**.

## Data Source Disclosure
Initial trained models use clearly labeled **synthetic development datasets** (`data_source="synthetic_development"`, 850 simulated projects per model). **Do not present synthetic outputs as verified real-world forecasts.** Import verified historical company CSVs via **AI Predictions → Datasets** and retrain before operational commitments.

## Models & Verified Evaluation Metrics (Synthetic Dev Split: 80/20)
| Model | Algorithm | Regression | Classification |
| :--- | :--- | :--- | :--- |
| Cost Overrun | XGBoost Regressor + Logistic Regression | R² `0.7191`, MAE `4.146%`, RMSE `5.216` | Accuracy `94.1%`, F1 `0.9684` |
| Construction Delay | Random Forest Regressor + Classifier | R² `0.8758`, MAE `5.898 days`, RMSE `7.503` | Accuracy `85.3%`, F1 `0.8437` |
| Material Demand | Multi-Output Random Forest | R²: Cement `0.9777`, Steel `0.9695`, Sand `0.9735`, Bricks `0.9702` | — |
| Labour Requirement | Random Forest Regressor | R² `0.9604`, MAE `2.942 workers` | — |
| Equipment Utilization | Random Forest Regressor | R² `0.6496`, MAE `4.630%`, RMSE `5.843` (improved from `0.3153` in PR #4) | — |

## Explainability & Limitations
- Every cost and delay prediction returns human-readable contributing factors and corrective recommendations.
- Weather delays rely exclusively on **manual user entry** (no external weather API dependency).
