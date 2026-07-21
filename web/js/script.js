// ============================================
// CONFIGURATION
// ============================================
const API_URL = "http://127.0.0.1:8000/predict";

// ============================================
// RÉCUPÉRATION DES ÉLÉMENTS DU DOM
// ============================================
const form = document.getElementById("predictForm");
const resultEmpty = document.getElementById("resultEmpty");
const resultContent = document.getElementById("resultContent");

const valueTop10 = document.getElementById("valueTop10");
const valuePodium = document.getElementById("valuePodium");
const valueWinner = document.getElementById("valueWinner");

const barTop10 = document.getElementById("barTop10");
const barPodium = document.getElementById("barPodium");
const barWinner = document.getElementById("barWinner");

const explainPlaceholder = document.getElementById("explainPlaceholder");
const explainBars = document.getElementById("explainBars");

// Dictionnaire pour traduire les noms techniques en noms lisibles
const FEATURE_LABELS = {
  grid: "Position de départ",
  driver_age: "Âge du pilote",
  driver_recent_form: "Forme du pilote",
  constructor_recent_form: "Forme de l'écurie"
};

// ============================================
// ÉCOUTEUR SUR LE FORMULAIRE
// ============================================
form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const payload = {
    grid: Number(document.getElementById("grid").value),
    driver_age: Number(document.getElementById("driverAge").value),
    driver_recent_form: Number(document.getElementById("driverForm").value),
    constructor_recent_form: Number(document.getElementById("constructorForm").value)
  };

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error("Réponse API invalide : " + response.status);
    }

    const data = await response.json();
    displayResults(data);

  } catch (error) {
    console.error("Erreur lors de l'appel API :", error);
    alert("Impossible de contacter l'API. Vérifie qu'elle est bien lancée (uvicorn).");
  }
});

// ============================================
// AFFICHAGE DES RÉSULTATS
// ============================================
function displayResults(data) {
  resultEmpty.classList.add("hidden");
  resultContent.classList.remove("hidden");

  updateMetric(valueTop10, barTop10, data.probability_top10);
  updateMetric(valuePodium, barPodium, data.probability_podium);
  updateMetric(valueWinner, barWinner, data.probability_winner);

  displayExplanation(data.explanation);
}

function updateMetric(valueElement, barElement, probability) {
  const percentage = Math.round(probability * 100);

  valueElement.textContent = percentage + "%";

  setTimeout(() => {
    barElement.style.width = percentage + "%";
  }, 50);
}

// ============================================
// AFFICHAGE DE L'EXPLICATION SHAP
// ============================================
function displayExplanation(explanation) {
  explainPlaceholder.classList.add("hidden");
  explainBars.classList.remove("hidden");

  const maxAbsImpact = Math.max(...explanation.map(e => Math.abs(e.impact)));

  explanation.forEach(item => {
    const barBlock = document.querySelector(`.explain-bar[data-feature="${mapToHtmlKey(item.feature)}"]`);
    if (!barBlock) return;

    const fill = barBlock.querySelector(".explain-bar__fill");
    const impactLabel = barBlock.querySelector(".explain-bar__impact");
    const featureLabel = barBlock.querySelector(".explain-bar__label");

    featureLabel.textContent = FEATURE_LABELS[item.feature] || item.feature;

    const widthPercent = (Math.abs(item.impact) / maxAbsImpact) * 100;

    setTimeout(() => {
      fill.style.width = widthPercent + "%";
    }, 50);

    fill.style.backgroundColor = item.impact >= 0 ? "var(--color-accent)" : "var(--color-text-muted)";

    const sign = item.impact >= 0 ? "+" : "";
    impactLabel.textContent = sign + (item.impact * 100).toFixed(1) + "%";
  });
}

function mapToHtmlKey(apiFeatureName) {
  const mapping = {
    grid: "grid",
    driver_age: "age",
    driver_recent_form: "driverForm",
    constructor_recent_form: "constructorForm"
  };
  return mapping[apiFeatureName];
}