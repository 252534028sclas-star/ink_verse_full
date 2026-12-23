#!/usr/bin/env python3
"""
InkVerse Top Picks Algorithm

This script fetches the top 10 most popular published stories
based on popularity score (reads + likes), sorted in descending order.

Usage: python top_picks.py

Output: JSON array of top stories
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

def get_top_picks_stories(conn):
    """Fetch top 10 published stories ordered by popularity (reads + likes)"""
    try:
        cursor = conn.cursor(prepared=True)
        query = """
            SELECT id, title, author, cover_image, `reads`, `likes`,
                   (`reads` + `likes`) as popularity_score
            FROM stories
            WHERE status = 'published'
            ORDER BY (`reads` + `likes`) DESC
            LIMIT 10
        """
        cursor.execute(query)
        stories = []

        for row in cursor.fetchall():
            story = {
                'id': int(row[0]),
                'title': row[1].decode('utf-8') if isinstance(row[1], bytearray) else str(row[1] or ''),
                'author': row[2].decode('utf-8') if isinstance(row[2], bytearray) else str(row[2] or ''),
                'cover_image': row[3].decode('utf-8') if isinstance(row[3], bytearray) else str(row[3] or ''),
                'reads': int(row[4]) if row[4] else 0,
                'likes': int(row[5]) if row[5] else 0,
                'popularity_score': int(row[6]) if row[6] else 0
            }
            stories.append(story)

        cursor.close()
        return stories

    except mysql.connector.Error as err:
        print(json.dumps({"error": f"Failed to fetch top picks: {err}"}))
        sys.exit(1)

def main():
    """Main function to execute the top picks algorithm"""
    # Get database connection
    conn = get_database_connection()

    try:
        # Get top picks stories
        top_stories = get_top_picks_stories(conn)

        # Prepare response
        response = {
            "success": True,
            "top_picks": top_stories,
            "count": len(top_stories)
        }

        # Output JSON
        print(json.dumps(response, indent=2))

    except Exception as e:
        error_response = {
            "success": False,
            "error": str(e)
        }
        print(json.dumps(error_response))

    finally:
        # Close database connection
        if conn:
            conn.close()

if __name__ == "__main__":
    main()