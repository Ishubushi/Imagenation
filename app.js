const PIN_KEY = "imagenation_family_pin";

const pinPanel = document.getElementById("pinPanel");
const pinInput = document.getElementById("pinInput");
const savePinBtn = document.getElementById("savePinBtn");

const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const dropPlaceholder = document.getElementById("dropPlaceholder");
const originalPreview = document.getElementById("originalPreview");
const uploadActions = document.getElementById("uploadActions");
const changePhotoBtn = document.getElementById("changePhotoBtn");
const fileNameLabel = document.getElementById("fileNameLabel");

const styleGrid = document.getElementById("styleGrid");
const faithfulnessSlider = document.getElementById("faithfulnessSlider");
const faithfulnessLabel = document.getElementById("faithfulnessLabel");
const notesInput = document.getElementById("notesInput");
const generateBtn = document.getElementById("generateBtn");
const generateBtnText = document.getElementById("generateBtnText");
const statusMessage = document.getElementById("statusMessage");

const emptyResult = document.getElementById("emptyResult");
const loadingResult = document.getElementById("loadingResult");
const singleResult = document.getElementById("singleResult");
const generatedImage = document.getElementById("generatedImage");

const toggleCompareBtn = document.getElementById("toggleCompareBtn");
const saveBtn = document.getElementById("saveBtn");
const downloadBtn = document.getElementById("downloadBtn");
const compareContainer = document.getElementById("compareContainer");
const compareBefore = document.getElementById("compareBefore");
const compareAfter = document.getElementById("compareAfter");
const compareBeforeWrap = document.getElementById("compareBeforeWrap");
const compareHandle = document.getElementById("compareHandle");
const compareRange = document.getElementById("compareRange");

const gallerySection = document.getElementById("gallerySection");
const galleryGrid = document.getElementById("galleryGrid");
const clearGalleryBtn = document.getElementById("clearGalleryBtn");

let selectedStyle = "photorealistic";
let uploadedDataUrl = null;
let uploadedMimeType = "image/png";
let latestResultUrl = null;
let compareMode = false;
const galleryItems = [];

const STYLE_PROMPTS = {
  photorealistic:
    "a lifelike, photorealistic photograph with natural lighting, realistic textures, soft shadows, and crisp detail",
  "3d-movie":
    "a high-end 3D animated family movie still with charming lighting, rich materials, soft subsurface scattering, and expressive warmth",
  storybook:
    "a richly detailed, realistic painted children's storybook illustration with natural depth, warm lighting, and painterly realism",
  claymation:
    "a charming, hyper-realistic stop-motion claymation miniature set photographed with a macro lens, soft studio lighting, and tactile clay textures",
};

const FAITHFULNESS_LABELS = {
  "1": "Creative",
  "2": "Balanced",
  "3": "Very Faithful",
};

const FAITHFULNESS_INSTRUCTIONS = {
  "1": "Use the drawing as strong inspiration for the subject, mood, and colors while freely refining proportions and environment.",
  "2": "Keep the main pose, composition, characters, objects, and color palette from the drawing while upgrading proportions and details naturally.",
  "3": "Strictly preserve the exact pose, orientation, placement, composition, character count, expressions, clothing, objects, and color palette from the child's drawing. Do not remove, rearrange, or change any elements she drew — only bring them to life with realistic materials, lighting, and depth.",
};

function init() {
  const savedPin = localStorage.getItem(PIN_KEY) || "";
  pinInput.value = savedPin;
}

function showStatus(text, isInfo = false) {
  statusMessage.textContent = text;
  statusMessage.classList.remove("hidden");
  statusMessage.classList.toggle("info", isInfo);
}

function clearStatus() {
  statusMessage.classList.add("hidden");
  statusMessage.textContent = "";
}

savePinBtn.addEventListener("click", () => {
  const pin = pinInput.value.trim();
  if (pin) {
    localStorage.setItem(PIN_KEY, pin);
  } else {
    localStorage.removeItem(PIN_KEY);
  }
  pinPanel.classList.add("hidden");
  clearStatus();
});

styleGrid.addEventListener("click", (event) => {
  const chip = event.target.closest(".style-chip");
  if (!chip) return;
  styleGrid.querySelectorAll(".style-chip").forEach((el) => el.classList.remove("active"));
  chip.classList.add("active");
  selectedStyle = chip.dataset.style;
});

faithfulnessSlider.addEventListener("input", () => {
  faithfulnessLabel.textContent = FAITHFULNESS_LABELS[faithfulnessSlider.value];
});

function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showStatus("Please select a valid image file (JPG, PNG, or WebP).");
    return;
  }
  clearStatus();
  uploadedMimeType = file.type;
  const reader = new FileReader();
  reader.onload = () => {
    uploadedDataUrl = reader.result;
    originalPreview.src = uploadedDataUrl;
    originalPreview.classList.remove("hidden");
    dropPlaceholder.classList.add("hidden");
    uploadActions.classList.remove("hidden");
    fileNameLabel.textContent = file.name;
    generateBtn.disabled = false;
  };
  reader.readAsDataURL(file);
}

fileInput.addEventListener("change", (event) => {
  if (event.target.files && event.target.files[0]) {
    handleFile(event.target.files[0]);
  }
});

changePhotoBtn.addEventListener("click", () => {
  fileInput.click();
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragover");
  });
});

dropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer.files && event.dataTransfer.files[0];
  if (file) handleFile(file);
});

function buildPrompt() {
  const styleDesc = STYLE_PROMPTS[selectedStyle] || STYLE_PROMPTS.photorealistic;
  const faithDesc = FAITHFULNESS_INSTRUCTIONS[faithfulnessSlider.value];
  const notes = notesInput.value.trim();

  let prompt = `Recreate this child's drawing as ${styleDesc}. ${faithDesc}`;
  if (notes) {
    prompt += ` Context from the parent about what she drew: ${notes}.`;
  }
  prompt += " Keep the result joyful, clean, and true to her imagination. Do not add text, watermarks, or frames.";
  return prompt;
}

function showResult(originalUrl, resultUrl) {
  latestResultUrl = resultUrl;
  emptyResult.classList.add("hidden");
  loadingResult.classList.add("hidden");

  generatedImage.src = resultUrl;
  compareBefore.src = originalUrl;
  compareAfter.src = resultUrl;
  updateComparePosition(50);

  if (compareMode) {
    compareContainer.classList.remove("hidden");
    singleResult.classList.add("hidden");
  } else {
    singleResult.classList.remove("hidden");
    compareContainer.classList.add("hidden");
  }

  toggleCompareBtn.classList.remove("hidden");
  saveBtn.classList.remove("hidden");
  downloadBtn.classList.remove("hidden");
  downloadBtn.href = resultUrl;
  downloadBtn.download = `imagenation-${selectedStyle}-${Date.now()}.png`;
}

async function dataUrlToFile(dataUrl, filename) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || "image/png" });
}

saveBtn.addEventListener("click", async () => {
  if (!latestResultUrl) return;
  const filename = `imagenation-${selectedStyle}-${Date.now()}.png`;
  try {
    const file = await dataUrlToFile(latestResultUrl, filename);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: "Imagenation Creation",
        files: [file],
      });
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  showStatus("Tap and hold the image to save it to Photos, or click Download.", true);
});

function addToGallery(originalUrl, resultUrl) {
  galleryItems.unshift({ originalUrl, resultUrl });
  gallerySection.classList.remove("hidden");
  galleryGrid.innerHTML = "";
  galleryItems.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-item";
    btn.title = "View this creation";
    const img = document.createElement("img");
    img.src = item.resultUrl;
    img.alt = `Creation ${galleryItems.length - idx}`;
    btn.appendChild(img);
    btn.addEventListener("click", () => {
      showResult(item.originalUrl, item.resultUrl);
    });
    galleryGrid.appendChild(btn);
  });
}

clearGalleryBtn.addEventListener("click", () => {
  galleryItems.length = 0;
  galleryGrid.innerHTML = "";
  gallerySection.classList.add("hidden");
});

function updateComparePosition(value) {
  compareRange.value = value;
  compareBeforeWrap.style.clipPath = `inset(0 ${100 - value}% 0 0)`;
  compareHandle.style.left = `${value}%`;
}

compareRange.addEventListener("input", () => {
  updateComparePosition(Number(compareRange.value));
});

toggleCompareBtn.addEventListener("click", () => {
  compareMode = !compareMode;
  toggleCompareBtn.textContent = compareMode ? "Single View" : "Compare Slider";
  if (latestResultUrl) {
    compareContainer.classList.toggle("hidden", !compareMode);
    singleResult.classList.toggle("hidden", compareMode);
  }
});

generateBtn.addEventListener("click", async () => {
  clearStatus();

  if (!uploadedDataUrl) {
    showStatus("Please upload a drawing first.");
    return;
  }

  const base64Data = uploadedDataUrl.split(",")[1];
  const prompt = buildPrompt();
  const savedPin = (localStorage.getItem(PIN_KEY) || "").trim();

  generateBtn.disabled = true;
  generateBtnText.textContent = "Recreating…";
  emptyResult.classList.add("hidden");
  singleResult.classList.add("hidden");
  compareContainer.classList.add("hidden");
  loadingResult.classList.remove("hidden");
  toggleCompareBtn.classList.add("hidden");
  saveBtn.classList.add("hidden");
  downloadBtn.classList.add("hidden");

  try {
    const headers = { "Content-Type": "application/json" };
    if (savedPin) {
      headers["x-family-pin"] = savedPin;
    }

    const response = await fetch("/api/recreate", {
      method: "POST",
      headers,
      body: JSON.stringify({
        prompt,
        mimeType: uploadedMimeType,
        base64Data,
      }),
    });

    const data = await response.json();

    if (response.status === 401 && data?.pinRequired) {
      pinPanel.classList.remove("hidden");
      pinInput.focus();
      throw new Error("Please enter the Family PIN above and click Unlock.");
    }

    if (!response.ok) {
      throw new Error(data?.error || `Request failed (${response.status}).`);
    }

    const resultUrl = data.imageDataUrl;
    if (!resultUrl) {
      throw new Error("No image was returned. Try again!");
    }

    compareMode = true;
    toggleCompareBtn.textContent = "Single View";
    showResult(uploadedDataUrl, resultUrl);
    addToGallery(uploadedDataUrl, resultUrl);
  } catch (err) {
    loadingResult.classList.add("hidden");
    emptyResult.classList.remove("hidden");
    showStatus(err.message || "Something went wrong while recreating the drawing.");
  } finally {
    generateBtn.disabled = !uploadedDataUrl;
    generateBtnText.textContent = "Recreate Drawing";
  }
});

init();
