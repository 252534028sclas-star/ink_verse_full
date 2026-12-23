#!/usr/bin/env python3

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
import joblib

def train_model():
    # Load dataset
    data = pd.read_csv("training_data.csv")

    # Features & target
    X = data[['reads', 'likes', 'time_spent']]
    y = data['clicked']

    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

    # Model
    model = RandomForestClassifier()
    model.fit(X_train, y_train)

    # Save model
    joblib.dump(model, "inkverse_model.pkl")

    print("Model trained and saved!")

if __name__ == "__main__":
    train_model()