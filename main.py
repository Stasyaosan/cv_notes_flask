import re

from flask import Flask, render_template, request, session, redirect
import cv2
import torch
from ultralytics import YOLO
import numpy as np
from collections import Counter
import base64

import db
from db import *
from werkzeug.security import check_password_hash, generate_password_hash
import json

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv('SECRET_KEY')

model = YOLO(os.getenv('MODEL_YOLO'))
device = 'cuda' if torch.cuda.is_available() else 'cpu'
model.to(device)
print(f"Модель загружена на устройство: {device}")

current_frame = None
current_objects = []
detection_enabled = True


def init_db():
    init_db_()


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/regPost', methods=['POST'])
def reg_post():
    data = request.json
    login = data.get('login')
    password = data.get('password')
    message = ''
    if re.match(r'^[a-zA-Z0-9.\-_]{6,}$', password):
        if re.match(r'^[0-9a-zA-Z]{6,}$', login):
            if login != password:
                if check_login(login):
                    hashed_password = generate_password_hash(password)
                    if reg_user(login, hashed_password):
                        session['login'] = login
                        session['id_user'] = get_user_id(login)
                        return json.dumps({'message': 'Вы успешно зарегистрированы', 'ok': True})
                    else:
                        message = 'Произошла ошибка при регистрации'
                else:
                    message = 'Что-то с логином'
            else:
                message = 'Логин и пароли не должны совпадать'
        else:
            message = 'Логин должен быть минимум 6 символов'
    else:
        message = 'Пароль должен быть минимум 6 символов'
    return json.dumps({'message': f'{message}', 'ok': False})


@app.route('/logout', methods=['GET'])
def logout():
    if 'id_user' in session and 'login' in session:
        del session['id_user']
        del session['login']
    return redirect('/')


@app.route('/authPost', methods=['POST'])
def auth_post():
    data = request.json
    login = data.get('login')
    password = data.get('password')
    if not db.check_login(login):
        if check_password_hash(get_hash_password(login), password):
            session['login'] = login
            session['id_user'] = get_user_id(login)
            return json.dumps({'message': 'Вы успешно вошли', 'ok': True})
        else:
            return json.dumps({'message': 'Неправильный пароль', 'ok': False})
    else:
        return json.dumps({'message': 'Неправильный логин', 'ok': False})


@app.route('/detect', methods=['POST'])
def detect_objects():
    try:
        data = request.json
        image_data = data['image']

        image_data = image_data.split(',')[1]
        image_bytes = base64.b64decode(image_data)

        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        results = model(img, device=device, verbose=False)

        detected_objects = []
        object_counts = Counter()

        if results[0].boxes is not None:
            for box in results[0].boxes:
                class_id = int(box.cls[0])
                object_name = model.names[class_id]
                confidence = float(box.conf[0])

                x1, y1, x2, y2 = box.xyxy[0].tolist()
                x, y, w, h = int(x1), int(y1), int(x2 - x1), int(y2 - y1)

                colors = [
                    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
                    '#DDA0DD', '#98D8C8', '#F7B731', '#FF6B6B', '#A8E6CF'
                ]
                color = colors[class_id % len(colors)]

                detected_objects.append({
                    'name': object_name,
                    'confidence': confidence,
                    'x': x,
                    'y': y,
                    'w': w,
                    'h': h,
                    'color': color
                })

                object_counts[object_name] += 1

        return json.dumps({
            'success': True,
            'detections': detected_objects,
            'objects': dict(object_counts)
        })

    except Exception as e:
        print(f"Ошибка распознавания: {e}")
        return json.dumps({'success': False, 'error': str(e)})


@app.route('/get_notes/<class_name>')
def get_notes(class_name):
    notes = get_notes_db(class_name)

    return json.dumps({
        'notes': [
            {
                'id': note[0],
                'text': note[1],
                'date': note[2]
            }
            for note in notes
        ]
    })


@app.route('/add_note', methods=['POST'])
def add_note():
    if 'id_user' in session:
        data = request.json
        class_name = data.get('class_name')
        note_text = data.get('note_text', '').strip()
        id_user = session['id_user']

        if not class_name or not note_text:
            return json.dumps({'error': 'Не заполнены поля'}), 400

        add_note_db(class_name, note_text, id_user)

        return json.dumps({'message': 'Заметка добавлена'}), 201
    else:
        return


@app.route('/edit_note', methods=['POST'])
def edit_note():
    data = request.json
    note_id = data.get('note_id')
    note_text = data.get('note_text', '').strip()

    edit_note_db(note_text, note_id)

    return json.dumps({'message': 'Заметка обновлена'})


@app.route('/delete_note', methods=['POST'])
def delete_note():
    data = request.json
    note_id = data.get('note_id')

    delete_note_db(note_id)

    return json.dumps({'message': 'Заметка удалена'})


init_db()
app.run(host='127.0.0.1', port=5000, debug=True)
