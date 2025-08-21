// Use your Teachable Machine model
const TM_URL = "https://teachablemachine.withgoogle.com/models/bfIkKtBXS/";

let model = null;
let webcam = null;       // tmImage.Webcam instance
let rafId = null;        // requestAnimationFrame id

// UI handles
const cameraBtn = document.getElementById("cameraBtn");
const uploadBtn = document.getElementById("uploadBtn");
const cameraSection = document.getElementById("cameraSection");
const uploadSection = document.getElementById("uploadSection");
const cameraCanvasContainer = document.getElementById("cameraCanvasContainer");
const cameraPredictions = document.getElementById("cameraPredictions");
const fileInput = document.getElementById("fileInput");
const uploadPlaceholder = document.getElementById("uploadPlaceholder");
const uploadedImage = document.getElementById("uploadedImage");
const uploadPredictions = document.getElementById("uploadPredictions");

// Load TM model once
async function loadModel() {
  const modelURL = TM_URL + "model.json";
  const metadataURL = TM_URL + "metadata.json";
  model = await tmImage.load(modelURL, metadataURL);
}

// Start / stop camera helpers
async function startCamera() {
  stopCamera(); // ensure clean state

  // Show placeholder while starting
  cameraCanvasContainer.innerHTML = `<div class="placeholder">Starting camera…</div>`;
  cameraPredictions.innerHTML = "";

  webcam = new tmImage.Webcam(420, 320, true); // (w, h, flip)
  try {
    // Try to use rear camera if present
    await webcam.setup({ facingMode: "environment" });
  } catch (e) {
    // Fallback to default camera
    await webcam.setup();
  }
  await webcam.play();

  // Insert the webcam canvas into our container
  cameraCanvasContainer.innerHTML = "";
  cameraCanvasContainer.appendChild(webcam.canvas);

  // Start prediction loop
  loop();
}

function stopCamera() {
  if (rafId) cancelAnimationFrame(rafId);
  if (webcam) {
    try { webcam.stop(); } catch (_) {}
    webcam = null;
  }
}

// Prediction loop for camera
async function loop() {
  if (!webcam || !model) return;
  webcam.update();
  await predictFromElement(webcam.canvas, cameraPredictions);
  rafId = requestAnimationFrame(loop);
}

// Generic prediction renderer
async function predictFromElement(el, outDiv) {
  const preds = await model.predict(el);
  preds.sort((a, b) => b.probability - a.probability);
  const highest = preds[0];

  outDiv.innerHTML = "";

  // Show all predictions, highlight highest
  preds.forEach(p => {
    const prob = (p.probability * 100).toFixed(2);
    const div = document.createElement("div");

    if (p.className === highest.className) {
      div.innerHTML = `<b style="color:green">${p.className}: ${prob}%</b>`;
    } else {
      div.innerText = `${p.className}: ${prob}%`;
    }

    outDiv.appendChild(div);
  });

  // Icon mapping
  const icons = {
    "Compost": "🌱",
    "Recycle": "♻️",
    "E-Waste": "⚡",
    "Trash": "🗑️"
  };

  // Show final result
  const resultDiv = document.createElement("div");
  resultDiv.style.marginTop = "15px";
  resultDiv.style.fontWeight = "bold";
  resultDiv.style.fontSize = "18px";
  resultDiv.style.textAlign = "center";
  resultDiv.style.color = "#2563eb";

  const icon = icons[highest.className] || "✅";
  resultDiv.innerText = `${icon} Detected Category: ${highest.className}`;
  outDiv.appendChild(resultDiv);
}

// Switch UI modes
function setActiveMode(mode) {
  if (mode === "camera") {
    cameraBtn.classList.add("active");
    uploadBtn.classList.remove("active");
    cameraSection.style.display = "block";
    uploadSection.style.display = "none";
    startCamera();
  } else {
    uploadBtn.classList.add("active");
    cameraBtn.classList.remove("active");
    cameraSection.style.display = "none";
    uploadSection.style.display = "block";
    stopCamera();
    // Reset upload box
    uploadPlaceholder.style.display = "flex";
    uploadedImage.style.display = "none";
    uploadPredictions.innerHTML = "";
  }
}

// Events
cameraBtn.addEventListener("click", () => setActiveMode("camera"));
uploadBtn.addEventListener("click", () => setActiveMode("upload"));

// Make label open file dialog
document.querySelector(".upload-label").addEventListener("click", () => fileInput.click());

// Handle file upload
fileInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  // Show preview centered
  const url = URL.createObjectURL(file);
  uploadedImage.src = url;
  uploadedImage.onload = async () => {
    uploadPlaceholder.style.display = "none";
    uploadedImage.style.display = "block";
    await predictFromElement(uploadedImage, uploadPredictions);
    URL.revokeObjectURL(url);
  };
});

// Boot
(async function boot() {
  try {
    await loadModel();
    setActiveMode("camera"); // default
  } catch (err) {
    alert("Failed to load model. Check your TM model URL in script.js");
    console.error(err);
  }
})();
