import numpy as np
import pandas as pd


def clean_dataframe(df: pd.DataFrame, numeric_cols: list[str], categorical_cols: list[str] | None = None) -> pd.DataFrame:
    """Impute missing values and clip extreme outliers via IQR fencing."""
    out = df.copy()
    for col in numeric_cols:
        if col not in out.columns:
            out[col] = 0.0
        out[col] = pd.to_numeric(out[col], errors="coerce")
        median = out[col].median()
        out[col] = out[col].fillna(0.0 if pd.isna(median) else median)
        q1, q3 = out[col].quantile(0.01), out[col].quantile(0.99)
        if q3 > q1:
            out[col] = np.clip(out[col], q1, q3)
    for col in (categorical_cols or []):
        if col not in out.columns:
            out[col] = "commercial"
        out[col] = out[col].fillna("commercial").astype(str).str.lower()
    return out
