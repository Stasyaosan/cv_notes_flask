(function() {
    let video = document.getElementById('video');
    let canvas = document.getElementById('canvas');
    let ctx = canvas.getContext('2d');
    let stream = null;
    let detectionInterval = null;
    let detectionEnabled = true;
    let currentClass = null;
    let currentEditId = null;

    const objectIcons = {
        'person': '👤', 'bicycle': '🚲', 'car': '🚗', 'motorcycle': '🏍', 'airplane': '✈',
        'bus': '🚌', 'train': '🚂', 'truck': '🚚', 'boat': '⛵', 'traffic light': '🚦',
        'fire hydrant': '🔥', 'stop sign': '🛑', 'parking meter': '🅿', 'bench': '🪑',
        'bird': '🐦', 'cat': '🐱', 'dog': '🐶', 'horse': '🐴', 'sheep': '🐑', 'cow': '🐮',
        'elephant': '🐘', 'bear': '🐻', 'zebra': '🦓', 'giraffe': '🦒', 'backpack': '🎒',
        'umbrella': '☂', 'handbag': '👜', 'tie': '👔', 'suitcase': '🧳', 'frisbee': '🥏',
        'skis': '🎿', 'snowboard': '🏂', 'sports ball': '⚽', 'kite': '🪁', 'baseball bat': '🏏',
        'baseball glove': '🥎', 'skateboard': '🛹', 'surfboard': '🏄', 'tennis racket': '🎾',
        'bottle': '🍾', 'wine glass': '🍷', 'cup': '🥤', 'fork': '🍴', 'knife': '🔪',
        'spoon': '🥄', 'bowl': '🥣', 'banana': '🍌', 'apple': '🍎', 'sandwich': '🥪',
        'orange': '🍊', 'broccoli': '🥦', 'carrot': '🥕', 'hot dog': '🌭', 'pizza': '🍕',
        'donut': '🍩', 'cake': '🎂', 'chair': '🪑', 'couch': '🛋', 'potted plant': '🪴',
        'bed': '🛏', 'dining table': '🍽', 'toilet': '🚽', 'tv': '📺', 'laptop': '💻',
        'mouse': '🖱', 'remote': '📟', 'keyboard': '⌨', 'cell phone': '📱', 'microwave': '微波',
        'oven': '🔥', 'toaster': '🍞', 'sink': '🚰', 'refrigerator': '🧊', 'book': '📖',
        'clock': '🕐', 'vase': '🏺', 'scissors': '✂', 'teddy bear': '🧸', 'hair drier': '💇',
        'toothbrush': '🪥'
    };

    function getObjectIcon(objectName) {
        return objectIcons[objectName.toLowerCase()] || '🔍';
    }

    window.startCamera = async function() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: "environment"
                }
            });
            video.srcObject = stream;
            await video.play();

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            document.getElementById('status').innerHTML = '<span>✅</span> Статус: Камера работает';
            document.getElementById('status').className = 'status active';

            startDetection();
        } catch (err) {
            console.error('Ошибка доступа к камере:', err);
            document.getElementById('status').innerHTML = '<span>❌</span> Статус: Ошибка доступа к камере';
            document.getElementById('status').className = 'status inactive';
        }
    };

    window.stopCamera = function() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
        if (detectionInterval) {
            clearInterval(detectionInterval);
            detectionInterval = null;
        }
        video.srcObject = null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        document.getElementById('status').innerHTML = '<span>⏹</span> Статус: Камера остановлена';
        document.getElementById('status').className = 'status inactive';
    };

    window.toggleDetection = function() {
        detectionEnabled = !detectionEnabled;
        const btn = document.getElementById('detectBtn');
        if (detectionEnabled) {
            btn.innerHTML = '<span>🔍</span> Распознавание: Вкл';
            btn.className = 'btn-success';
            document.getElementById('status').innerHTML = '<span>✅</span> Статус: Распознавание активно';
        } else {
            btn.innerHTML = '<span>⛔</span> Распознавание: Выкл';
            btn.className = 'btn-danger';
            document.getElementById('status').innerHTML = '<span>⚠</span> Статус: Распознавание отключено';
        }
    };

    function startDetection() {
        if (detectionInterval) clearInterval(detectionInterval);
        detectionInterval = setInterval(captureAndDetect, 500);
    }

    async function captureAndDetect() {
        if (!detectionEnabled || !video.srcObject || video.readyState !== 4) return;

        try {
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = video.videoWidth;
            tempCanvas.height = video.videoHeight;
            const tempCtx = tempCanvas.getContext('2d');
            tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

            const imageData = tempCanvas.toDataURL('image/jpeg', 0.8);

            const response = await fetch('/detect', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ image: imageData })
            });

            const data = await response.json();

            if (data.success) {
                drawDetections(data.detections, tempCanvas.width, tempCanvas.height);
                updateObjectsList(data.objects);
            }
        } catch (err) {
            console.error('Ошибка распознавания:', err);
        }
    }

    function drawDetections(detections, width, height) {
        if (!canvas || !ctx) return;

        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        detections.forEach(det => {
            ctx.strokeStyle = det.color;
            ctx.lineWidth = 2;
            ctx.strokeRect(det.x, det.y, det.w, det.h);

            ctx.fillStyle = det.color;
            ctx.font = 'bold 16px Arial';
            const icon = getObjectIcon(det.name);
            const text = `${icon} ${det.name}`;
            const textWidth = ctx.measureText(text).width;
            ctx.fillRect(det.x, det.y - 25, textWidth + 10, 25);

            ctx.fillStyle = 'white';
            ctx.fillText(text, det.x + 5, det.y - 8);

            ctx.font = '12px Arial';
            ctx.fillStyle = det.color;
            ctx.fillText(`${Math.round(det.confidence * 100)}%`, det.x, det.y - 30);
        });
    }

    function updateObjectsList(objects) {
        const container = document.getElementById('objects-list');
        const notesSection = document.getElementById('notes-section');

        if (!objects || Object.keys(objects).length === 0) {
            container.innerHTML = '<div class="empty-state"><span>🔍</span>Нет обнаруженных объектов</div>';
            notesSection.style.display = 'none';
            return;
        }

        notesSection.style.display = 'block';
        container.innerHTML = '';

        for (const [objectName, count] of Object.entries(objects)) {
            const objectDiv = document.createElement('div');
            objectDiv.className = 'object-card';
            objectDiv.onclick = () => selectObject(objectName);
            objectDiv.innerHTML = `
                <div class="object-icon">${getObjectIcon(objectName)}</div>
                <div class="object-info">
                    <div class="object-name">${objectName}</div>
                    <div class="object-count"><span>🔍</span> Обнаружено: ${count}</div>
                </div>
            `;
            container.appendChild(objectDiv);
        }
    }

    async function selectObject(className) {
        currentClass = className;
        document.getElementById('notes-section').style.display = 'block';
        await loadNotes(className);
    }

    async function loadNotes(className) {
        try {
            const response = await fetch(`/get_notes/${encodeURIComponent(className)}`);
            const data = await response.json();
            displayNotes(data.notes);
        } catch (error) {
            console.error('Ошибка загрузки заметок:', error);
        }
    }

    function displayNotes(notes) {
        const container = document.getElementById('notes-list');
        if (!notes || notes.length === 0) {
            container.innerHTML = '<div class="empty-state"><span>📝</span>Нет заметок</div>';
            return;
        }

        container.innerHTML = '';
        notes.forEach(note => {
            const noteDiv = document.createElement('div');
            noteDiv.className = 'note-item';
            noteDiv.innerHTML = `
                <div class="note-text">${escapeHtml(note.text)}</div>
                <div class="note-date"><span>📅</span> ${note.date}</div>
                <div class="note-actions">
                    <button class="btn-small btn-primary" onclick="window.editNote('${note.id}', '${escapeHtml(note.text)}')">
                        <span>✏️</span> Редактировать
                    </button>
                    <button class="btn-small btn-danger" onclick="window.deleteNote('${note.id}')">
                        <span>🗑</span> Удалить
                    </button>
                </div>
            `;
            container.appendChild(noteDiv);
        });
    }

    window.addNote = async function() {
        if (!currentClass) {
            alert('⚠ Сначала выберите объект');
            return;
        }

        const text = document.getElementById('note-text').value.trim();
        if (!text) {
            alert('⚠ Введите текст заметки');
            return;
        }

        try {
            const response = await fetch('/add_note', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    class_name: currentClass,
                    note_text: text
                })
            });

            if (response.ok) {
                document.getElementById('note-text').value = '';
                await loadNotes(currentClass);
            } else {
                alert('❌ Ошибка при сохранении заметки');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            alert('❌ Ошибка при сохранении заметки');
        }
    };

    window.editNote = function(id, text) {
        currentEditId = id;
        document.getElementById('edit-note-text').value = text;
        document.getElementById('modal').style.display = 'flex';
    };

    window.saveEdit = async function() {
        const newText = document.getElementById('edit-note-text').value.trim();
        if (!newText) {
            alert('⚠ Введите текст заметки');
            return;
        }

        try {
            const response = await fetch('/edit_note', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    note_id: currentEditId,
                    note_text: newText
                })
            });

            if (response.ok) {
                closeModal();
                if (currentClass) {
                    await loadNotes(currentClass);
                }
            } else {
                alert('❌ Ошибка при редактировании');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            alert('❌ Ошибка при редактировании');
        }
    };

    window.deleteNote = async function(id) {
        if (!confirm('🗑 Удалить заметку?')) return;

        try {
            const response = await fetch('/delete_note', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ note_id: id })
            });

            if (response.ok && currentClass) {
                await loadNotes(currentClass);
            }
        } catch (error) {
            console.error('Ошибка:', error);
            alert('❌ Ошибка при удалении');
        }
    };

    window.closeModal = function() {
        document.getElementById('modal').style.display = 'none';
        currentEditId = null;
    };

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    document.addEventListener('DOMContentLoaded', () => {
        startCamera();
    });
})();