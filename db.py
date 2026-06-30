import sqlite3
from dotenv import load_dotenv
import os

load_dotenv()


def init_db_():
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute('''
           CREATE TABLE IF NOT EXISTS users (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                login TEXT NOT NULL,
                password  TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )''')
    cursor.execute('''
           CREATE TABLE IF NOT EXISTS notes (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                class_name TEXT NOT NULL,
                note_text  TEXT NOT NULL,
                user_id INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                foreign key (user_id) references users(id)
            )''')
    conn.commit()
    conn.close()
    print("База данных инициализирована")


def get_notes_db(class_name):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute('''
                   SELECT id, note_text, created_at
                   FROM notes
                   WHERE class_name = ?
                   ORDER BY created_at DESC
                   ''', (class_name,))
    notes = cursor.fetchall()
    conn.close()
    return notes


def add_note_db(class_name, note_text, id_user):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO notes (class_name, note_text, id_user) VALUES (?, ?, ?)',
        (class_name, note_text, id_user)
    )
    conn.commit()
    conn.close()


def edit_note_db(note_text, note_id):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute(
        'UPDATE notes SET note_text = ? WHERE id = ?',
        (note_text, note_id)
    )
    conn.commit()
    conn.close()


def delete_note_db(note_id):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute('DELETE FROM notes WHERE id = ?', (note_id,))
    conn.commit()
    conn.close()


def check_login(login):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute('select * from users where login = ?', (login,))
    if cursor.fetchone():
        conn.close()
        return False
    conn.close()
    return True


def reg_user(login, password):
    try:
        conn = sqlite3.connect(os.getenv('DB_NAME'))
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (login, password) VALUES (?, ?)",
            (login, password),
        )

        conn.commit()
        conn.close()
        return True
    except:
        return False


def get_user_id(login):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute('select id from users where login = ?', (login,))
    id_user = cursor.fetchone()[0]
    conn.close()
    return id_user


def get_hash_password(login):
    conn = sqlite3.connect(os.getenv('DB_NAME'))
    cursor = conn.cursor()
    cursor.execute('select password from users where login = ?', (login,))
    hash_password = cursor.fetchone()[0]
    conn.close()
    return hash_password
