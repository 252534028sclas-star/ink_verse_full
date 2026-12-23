#!/usr/bin/env python3

import mysql.connector
import pandas as pd
import json
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

# -------------------------------
# DATABASE CONNECTION
# -------------------------------
def get_db_connection():
    return mysql.connector.connect(
        host='localhost',
        user='root',
        password='',
        database='inkverse_db'
    )

# -------------------------------
# FETCH TRAINING DATA
# -------------------------------
def get_training_data(conn):
    """
    You MUST have a user_interactions table like:
    user_id, story_id, reads, likes, time_spent, clicked
    """
    query = """
        SELECT reads, likes, time_spent, clicked
        FROM user_interactions
    """
    return pd.read_sql(query, conn)

# -------------------------------
# TRAIN MODEL
# -------------------------------
def train_model(data):
    X = data[['reads', 'likes', 'time_spent']]
    y = data['clicked']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2
    )

    model = RandomForestClassifier()
    model.fit(X_train, y_train)

    return model

# -------------------------------
# FETCH STORIES
# -------------------------------
def get_stories(conn):
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT id, title, author, cover_image, reads, likes
        FROM stories
        WHERE status = 'published'
    """
    cursor.execute(query)
    return cursor.fetchall()

# -------------------------------
# ML PREDICTION
# -------------------------------
def predict_top_picks(model, stories):
    predictions = []

    for story in stories:
        features = [[
            story['reads'],
            story['likes'],
            60  # placeholder (replace later with real avg time)
        ]]

        score = model.predict_proba(features)[0][1]

        story['ml_score'] = float(score)
        predictions.append(story)

    predictions.sort(key=lambda x: x['ml_score'], reverse=True)

    return predictions[:10]

# -------------------------------
# MAIN
# -------------------------------
def main():
    conn = get_db_connection()

    try:
        # Step 1: Load training data
        data = get_training_data(conn)

        # Step 2: Train model
        model = train_model(data)

        # Step 3: Get stories
        stories = get_stories(conn)

        # Step 4: Predict top picks
        top_picks = predict_top_picks(model, stories)

        print(json.dumps({
            "success": True,
            "top_picks": top_picks,
            "count": len(top_picks)
        }, indent=2))

    except Exception as e:
        print(json.dumps({
            "success": False,
            "error": str(e)
        }))

    finally:
        conn.close()

if __name__ == "__main__":
    main()