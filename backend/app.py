from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from ultralytics import YOLO
from PIL import Image
import cv2
import os

app = Flask(__name__)
CORS(app)

# ✅ load model
model = YOLO("best.pt")

# ✅ HOME ROUTE
@app.route('/')
def home():
    return "Backend is running ✅"


# =========================
# ✅ IMAGE DETECTION
# =========================
@app.route('/predict', methods=['POST'])
def predict():
    try:
        print("Image request received")

        file = request.files['image']
        file_path = "temp.jpg"
        file.save(file_path)

        img = Image.open(file_path)
        width, height = img.size

        results = model(file_path)

        detections = []

        for r in results:
            for box in r.boxes:
                cls = int(box.cls[0])
                label = model.names[cls]
                conf = float(box.conf[0])

                x1, y1, x2, y2 = map(float, box.xyxy[0])

                detections.append({
                    "label": label,
                    "confidence": round(conf, 2),
                    "box": [x1, y1, x2, y2],
                    "image_width": width,
                    "image_height": height
                })

        return jsonify({
            "detections": detections,
            "image_width": width,
            "image_height": height
        })

    except Exception as e:
        print("Error:", e)
        return jsonify({"error": str(e)}), 500


# =========================
# 🎥 VIDEO DETECTION (FIXED)
# =========================
@app.route('/predict_video', methods=['POST'])
def predict_video():
    try:
        print("Video request received")

        file = request.files['video']
        input_path = "input.mp4"
        output_path = "output.mp4"

        file.save(input_path)

        cap = cv2.VideoCapture(input_path)

        width = int(cap.get(3))
        height = int(cap.get(4))
        fps = cap.get(cv2.CAP_PROP_FPS)

        # ✅ FIX FPS ISSUE
        if fps == 0:
            fps = 25

        # 🔥🔥 MAIN FIX (codec change)
        fourcc = cv2.VideoWriter_fourcc(*'avc1')

        out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            results = model(frame)

            for r in results:
                for box in r.boxes:
                    cls = int(box.cls[0])
                    label = model.names[cls]
                    conf = float(box.conf[0])

                    x1, y1, x2, y2 = map(int, box.xyxy[0])

                    # 🔲 DRAW BOX
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)

                    # TEXT
                    cv2.putText(
                        frame,
                        f"{label} {conf:.2f}",
                        (x1, y1 - 10),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.6,
                        (0, 0, 255),
                        2
                    )

            out.write(frame)

        cap.release()
        out.release()

        # 🔥 VERY IMPORTANT (flush video properly)
        cv2.destroyAllWindows()

        print("Video processing done")

        return send_file(
            output_path,
            mimetype='video/mp4',
            as_attachment=False
        )

    except Exception as e:
        print("Error:", e)
        return jsonify({"error": str(e)}), 500


# =========================
# RUN APP
# =========================
if __name__ == "__main__":
    app.run(debug=True)