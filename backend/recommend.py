#!/usr/bin/env python3
"""
InkVerse Content Recommendation Algorithm

This script implements a simple content-based filtering algorithm for story recommendations.
It takes a user_id as a command-line argument and returns top 10 recommended stories
based on the user's preferred genres, ranked by engagement score (reads + likes).

Usage: python recommend.py <user_id>

Output: JSON array of recommended stories
"""

import mysql.connector
import json
import sys

def get_database_connection():
    """Establish database connection to inkverse_db"""
    try:
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='',
            database='inkverse_db'
        )
        return conn
    except mysql.connector.Error as err:
        print(json.dumps({"error": f"Database connection failed: {err}"}))
        sys.exit(1)

def get_user_genres(conn, user_id):
    """Fetch user's preferred genres from user_genres table"""
    try:
        cursor = conn.cursor(prepared=True)
        query = """
            SELECT g.name
            FROM user_genres ug
            JOIN genres g ON ug.genre_id = g.id
            WHERE ug.user_id = %s
        """
        cursor.execute(query, (user_id,))
        genres = [row[0] for row in cursor.fetchall()]
        cursor.close()
        return genres
    except mysql.connector.Error as err:
        print(json.dumps({"error": f"Failed to fetch user genres: {err}"}))
        sys.exit(1)

def get_recommended_stories(conn, genres):
    """Fetch and rank recommended stories based on user's genres"""
    try:
        cursor = conn.cursor(prepared=True)
        # Create placeholders for IN clause
        placeholders = ','.join(['%s'] * len(genres))
        query = f"""
            SELECT id, title, author, genre, reads, likes, (reads + likes) as engagement_score
            FROM stories
            WHERE status = 'published' AND genre IN ({placeholders})
            ORDER BY engagement_score DESC
            LIMIT 10
        """
        cursor.execute(query, genres)
        stories = []
        for row in cursor.fetchall():
            story = {
                "id": row[0],
                "title": row[1],
                "author": row[2],
                "genre": row[3],
                "reads": row[4],
                "likes": row[5],
                "engagement_score": row[6]
            }
            stories.append(story)
        cursor.close()
        return stories
    except mysql.connector.Error as err:
        print(json.dumps({"error": f"Failed to fetch stories: {err}"}))
        sys.exit(1)

def main():
    # Validate command-line arguments
    if len(sys.argv) != 2:
        print(json.dumps({"error": "Usage: python recommend.py <user_id>"}))
        sys.exit(1)

    try:
        user_id = int(sys.argv[1])
    except ValueError:
        print(json.dumps({"error": "user_id must be an integer"}))
        sys.exit(1)

    # Connect to database
    conn = get_database_connection()

    # Get user's preferred genres
    user_genres = get_user_genres(conn, user_id)

    # Handle case where user has no genres
    if not user_genres:
        conn.close()
        print(json.dumps({"recommendations": [], "message": "No genres found for this user"}))
        return

    # Get recommended stories
    recommendations = get_recommended_stories(conn, user_genres)

    # Close connection
    conn.close()

    # Output JSON
    output = {
        "user_id": user_id,
        "user_genres": user_genres,
        "recommendations": recommendations
    }
    print(json.dumps(output, indent=2))

if __name__ == "__main__":
    main()