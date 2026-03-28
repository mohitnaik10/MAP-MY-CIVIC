import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { issues } from "../data/issues";

import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function Dashboard() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  // 🔥 AI STATES
  const [file, setFile] = useState(null);
  const [imageURL, setImageURL] = useState(null);
  const [result, setResult] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(false);

  // ✅ SCALING FIX
  const [originalSize, setOriginalSize] = useState({ width: 1, height: 1 });
  const [displaySize, setDisplaySize] = useState({ width: 1, height: 1 });

  // 🎥 VIDEO STATES
  const [videoFile, setVideoFile] = useState(null);
  const [videoURL, setVideoURL] = useState(null);
  const [videoLoading, setVideoLoading] = useState(false);

  // =========================
  // 🔥 IMAGE DETECTION
  // =========================
  const handleUpload = async () => {
    try {
      if (!file) {
        alert("Please select image");
        return;
      }

      setLoading(true);

      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch("http://127.0.0.1:5000/predict", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      const detections = data.detections || [];
      setResult(detections);

      // ✅ COUNT LOGIC
      const countMap = {};
      detections.forEach((d) => {
        countMap[d.label] = (countMap[d.label] || 0) + 1;
      });
      setCounts(countMap);

      // ✅ ORIGINAL IMAGE SIZE
      setOriginalSize({
        width: data.image_width,
        height: data.image_height,
      });
    } catch (err) {
      console.error("Error:", err);
      alert("Error connecting to backend");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // 🎥 VIDEO DETECTION (FIXED)
  // =========================
  const handleVideoUpload = async () => {
    try {
      if (!videoFile) {
        alert("Please select video");
        return;
      }

      setVideoLoading(true);

      const formData = new FormData();
      formData.append("video", videoFile);

      const res = await fetch("http://127.0.0.1:5000/predict_video", {
        method: "POST",
        body: formData,
      });

      const blob = await res.blob();

      // 🔥 FIX: force refresh
      const url = URL.createObjectURL(blob);

      setVideoURL(null);
      setTimeout(() => {
        setVideoURL(url);
      }, 100);
    } catch (err) {
      console.error(err);
      alert("Video processing failed");
    } finally {
      setVideoLoading(false);
    }
  };

  const getColor = (status) => {
    if (status === "Critical") return "red";
    if (status === "In Progress") return "orange";
    if (status === "Resolved") return "green";
    return "gray";
  };

  const filteredIssues = issues.filter((issue) => {
    const matchCategory = filter === "All" || issue.category === filter;

    const matchSearch =
      issue.title.toLowerCase().includes(search.toLowerCase()) ||
      issue.location.toLowerCase().includes(search.toLowerCase());

    return matchCategory && matchSearch;
  });

  return (
    <div className="bg-gray-100 min-h-screen">
      <Navbar />

      <div className="px-10 py-8">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-blue-900 to-teal-600 text-white p-8 rounded-2xl mb-8">
          <h1 className="text-3xl font-bold mb-2">Civic Issues Dashboard</h1>
          <p className="text-gray-200">
            Real-time monitoring of civic issues detected across the city
          </p>
        </div>

        {/* ========================= */}
        {/* 🔥 AI SECTION */}
        {/* ========================= */}
        <div className="bg-white p-6 rounded-xl shadow mb-8">
          <h2 className="text-xl font-semibold mb-4"> Image Detection </h2>

          {/* IMAGE INPUT */}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files[0];
              setFile(f);
              setImageURL(URL.createObjectURL(f));

              setResult([]);
              setCounts({});
            }}
            className="mb-3"
          />

          <br />

          <button
            onClick={handleUpload}
            className="bg-blue-900 text-white px-4 py-2 rounded"
          >
            {loading ? "Detecting..." : "Upload & Detect"}
          </button>

          {/* IMAGE + BOXES */}
          {imageURL && (
            <div className="relative mt-6 inline-block">
              <img
                src={imageURL}
                alt="upload"
                className="rounded max-w-full"
                onLoad={(e) => {
                  const img = e.target;
                  setDisplaySize({
                    width: img.clientWidth,
                    height: img.clientHeight,
                  });
                }}
              />

              {result.map((d, i) => {
                if (!originalSize.width || !displaySize.width) return null;

                const scaleX = displaySize.width / originalSize.width;
                const scaleY = displaySize.height / originalSize.height;

                return (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      border: "3px solid red",
                      left: d.box[0] * scaleX,
                      top: d.box[1] * scaleY,
                      width: (d.box[2] - d.box[0]) * scaleX,
                      height: (d.box[3] - d.box[1]) * scaleY,
                      pointerEvents: "none",
                    }}
                  >
                    <span className="bg-red-500 text-white text-xs px-1">
                      {d.label} ({d.confidence})
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* COUNT */}
          <div className="mt-4">
            {Object.keys(counts).map((key) => (
              <p key={key}>
                {key} ({counts[key]} detections)
              </p>
            ))}
          </div>

          {/* ========================= */}
          {/* 🎥 VIDEO SECTION */}
          {/* ========================= */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-3">Video Detection </h3>

            <input
              type="file"
              accept="video/*"
              onChange={(e) => {
                setVideoFile(e.target.files[0]);
                setVideoURL(null);
              }}
              className="mb-3"
            />

            <br />

            <button
              onClick={handleVideoUpload}
              className="bg-green-700 text-white px-4 py-2 rounded"
            >
              {videoLoading ? "Processing..." : "Upload Video"}
            </button>

            {videoURL && (
              <div className="mt-4">
                {/* 🔥 FIXED VIDEO PLAYER */}
                <video
                  key={videoURL}
                  src={videoURL}
                  controls
                  autoPlay
                  playsInline
                  className="mt-4 rounded"
                  width="600"
                />
              </div>
            )}
          </div>
        </div>

        {/* ========================= */}
        {/* REST (UNCHANGED) */}
        {/* ========================= */}

        <div className="grid grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 border">
            <p className="text-gray-500">Total Issues</p>
            <h2 className="text-3xl font-bold">{issues.length}</h2>
          </div>

          <div className="bg-white rounded-xl p-6 border">
            <p className="text-gray-500">Resolved</p>
            <h2 className="text-3xl font-bold text-green-600">
              {issues.filter((i) => i.status === "Resolved").length}
            </h2>
          </div>

          <div className="bg-white rounded-xl p-6 border">
            <p className="text-gray-500">In Progress</p>
            <h2 className="text-3xl font-bold text-yellow-500">
              {issues.filter((i) => i.status === "In Progress").length}
            </h2>
          </div>

          <div className="bg-white rounded-xl p-6 border">
            <p className="text-gray-500">Critical</p>
            <h2 className="text-3xl font-bold text-red-500">
              {issues.filter((i) => i.status === "Critical").length}
            </h2>
          </div>
        </div>

        <h2 className="text-xl font-semibold mb-4">Issue Locations</h2>

        <div className="rounded-xl overflow-hidden shadow-lg mb-10">
          <MapContainer
            center={[19.076, 72.8777]}
            zoom={13}
            style={{ height: "400px", width: "100%" }}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {issues.map((issue) => (
              <CircleMarker
                key={issue.id}
                center={[issue.lat, issue.lng]}
                radius={8}
                pathOptions={{
                  color: getColor(issue.status),
                  fillColor: getColor(issue.status),
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  <div className="space-y-1">
                    <h3 className="font-semibold">{issue.title}</h3>
                    <p className="text-sm text-gray-600">{issue.location}</p>
                    <p className="text-xs text-gray-500">
                      Status: {issue.status}
                    </p>

                    <button
                      onClick={() => navigate(`/issue/${issue.id}`)}
                      className="text-blue-600 text-sm mt-1"
                    >
                      View Details
                    </button>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
