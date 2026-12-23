import joblib
import mysql.connector
import json

def get_db_connection():
    return mysql.connector.connect(
        host='localhost',
        user='root',
        password='',
        database='inkverse_db'
    )

def get_stories(conn):
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT id, title, author, cover_image, reads, likes
        FROM stories
        WHERE status = 'published'
    """
    cursor.execute(query)
    return cursor.fetchall()

def predict_top_picks(stories):
    model = joblib.load("inkverse_model.pkl")

    predictions = []

    for story in stories:
        features = [[
            story['reads'],
            story['likes'],
            60  # dummy time_spent (replace with real data)
        ]]

        score = model.predict_proba(features)[0][1]

        story['ml_score'] = float(score)
        predictions.append(story)

    # Sort by ML score
    predictions.sort(key=lambda x: x['ml_score'], reverse=True)

    return predictions[:10]

def main():
    conn = get_db_connection()
    stories = get_stories(conn)

    top_picks = predict_top_picks(stories)

    print(json.dumps({
        "success": True,
        "top_picks": top_picks
    }, indent=2))

    conn.close()

if __name__ == "__main__":
    main()