# Secondary Disease Prediction

An AI-powered healthcare application for disease prediction, secondary risk assessment, and patient health management.

## Features
- ML-based prediction for Diabetes, Heart Disease and Parkinson's in the current prediction interface.
- Six disease model datasets included in the training pipeline.
- Secondary risk assessment and SHAP-based explanations.
- AI health guidance integration.
- Patient profiles, prediction history and medical document management.
- Emergency QR card and medical passport.

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI
- **ML:** Scikit-learn, Logistic Regression, SVM, MLPClassifier
- **Data & Explainability:** Pandas, NumPy, SHAP, SMOTE
- **Database:** PostgreSQL, MongoDB
- **Authentication:** JWT

## Workflow
1. User logs in and selects a prediction module.
2. Enters the required health parameters.
3. FastAPI processes the request using a trained ML model.
4. The application displays the prediction, risk assessment and explanations.
5. Prediction records can be saved for future references.

## Setup

**Backend**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend** (in a separate terminal)
```bash
cd frontend
npm install
npm run dev
```

Configure the required environment variables and databases before running the application.

## Disclaimer
For educational and research purposes only. Predictions are not medical diagnoses or a substitute for professional medical advice.

## Author
**Subhika S** · [GitHub](https://github.com/Subhika-Sj)
