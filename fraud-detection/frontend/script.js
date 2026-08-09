// ============================================================================
// script.js — FraudShield Frontend Logic
// ============================================================================
// Handles: model stats loading, single transaction prediction, bulk CSV
// upload with drag-and-drop, paginated results, animated background
// particles, and toast notifications.
// ============================================================================

const API_BASE = "http://localhost:5000";

// ── Animated Background Particles ───────────────────────────────────────────
(function initParticles() {
    const container = document.getElementById("bgParticles");
    if (!container) return;

    const PARTICLE_COUNT = 35;
    const colors = [
        "rgba(0, 212, 255, 0.3)",
        "rgba(168, 85, 247, 0.25)",
        "rgba(255, 215, 0, 0.2)",
        "rgba(46, 213, 115, 0.2)",
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = document.createElement("div");
        p.classList.add("particle");
        const size = Math.random() * 4 + 2;
        const duration = Math.random() * 20 + 15;
        const delay = Math.random() * 20;
        const left = Math.random() * 100;
        const color = colors[Math.floor(Math.random() * colors.length)];

        p.style.cssText = `
            width: ${size}px;
            height: ${size}px;
            left: ${left}%;
            background: ${color};
            animation-duration: ${duration}s;
            animation-delay: ${delay}s;
            box-shadow: 0 0 ${size * 3}px ${color};
        `;
        container.appendChild(p);
    }
})();


// ── Toast Notifications ─────────────────────────────────────────────────────
function showToast(message, type = "error") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `${type === "error" ? "⚠" : "✓"} ${message}`;
    container.appendChild(toast);

    // Auto-remove after animation
    setTimeout(() => toast.remove(), 4000);
}


// ── 1. Model Stats Table ────────────────────────────────────────────────────
async function loadModelStats() {
    const loader = document.getElementById("statsLoader");
    const table = document.getElementById("statsTable");
    const tbody = document.getElementById("statsBody");

    try {
        const res = await fetch(`${API_BASE}/api/model-stats`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const stats = await res.json();

        // Display order: individual models first, then ensemble
        const displayOrder = [
            { key: "Random Forest", label: "Random Forest" },
            { key: "Logistic Regression", label: "Logistic Regression" },
            { key: "XGBoost", label: "XGBoost" },
            { key: "Ensemble", label: "Ensemble (Avg)" },
        ];

        tbody.innerHTML = "";
        for (const { key, label } of displayOrder) {
            const s = stats[key];
            if (!s) continue;

            const tr = document.createElement("tr");
            if (key === "Ensemble") tr.classList.add("ensemble-row");

            tr.innerHTML = `
                <td>${label}</td>
                <td>${s.accuracy.toFixed(4)}</td>
                <td>${s.precision.toFixed(4)}</td>
                <td>${s.recall.toFixed(4)}</td>
                <td>${s.f1_score.toFixed(4)}</td>
                <td>${s.roc_auc.toFixed(4)}</td>
            `;
            tbody.appendChild(tr);
        }

        loader.classList.add("hidden");
        table.classList.remove("hidden");
    } catch (err) {
        loader.innerHTML = `<span style="color: var(--red);">⚠ Could not load model stats. Is the API running?</span>`;
        console.error("Model stats error:", err);
    }
}

// Load on page ready
document.addEventListener("DOMContentLoaded", loadModelStats);


// ── 2. Single Transaction Prediction ────────────────────────────────────────
const singleForm = document.getElementById("singleForm");
const checkBtn = document.getElementById("checkBtn");

singleForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Gather input values
    const payload = {
        Amount: parseFloat(document.getElementById("input-amount").value) || 0,
        Time: parseFloat(document.getElementById("input-time").value) || 0,
        V1: parseFloat(document.getElementById("input-v1").value) || 0,
        V2: parseFloat(document.getElementById("input-v2").value) || 0,
        V3: parseFloat(document.getElementById("input-v3").value) || 0,
        V4: parseFloat(document.getElementById("input-v4").value) || 0,
        V10: parseFloat(document.getElementById("input-v10").value) || 0,
        V14: parseFloat(document.getElementById("input-v14").value) || 0,
        V17: parseFloat(document.getElementById("input-v17").value) || 0,
    };

    // Fill remaining V-features with 0
    for (let i = 5; i <= 28; i++) {
        if (![10, 14, 17].includes(i)) {
            payload[`V${i}`] = 0;
        }
    }

    // Disable button & show loading state
    checkBtn.disabled = true;
    checkBtn.innerHTML = `<div class="spinner" style="width:18px;height:18px;border-width:2px;"></div> Analyzing...`;

    try {
        const res = await fetch(`${API_BASE}/api/predict`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || `HTTP ${res.status}`);
        }

        const data = await res.json();
        displaySingleResult(data);
    } catch (err) {
        showToast(`Prediction failed: ${err.message}`);
        console.error("Predict error:", err);
    } finally {
        checkBtn.disabled = false;
        checkBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Check Transaction`;
    }
});

function displaySingleResult(data) {
    const resultCard = document.getElementById("singleResult");
    const badge = document.getElementById("resultBadge");
    const prob = document.getElementById("resultProb");

    const isFraud = data.prediction === "FRAUD";
    const pct = (data.ensemble_probability * 100).toFixed(1);

    // Badge
    badge.className = `result-badge ${isFraud ? "fraud" : "legit"}`;
    badge.textContent = isFraud ? "🔴 FRAUD DETECTED" : "🟢 LEGITIMATE";

    // Probability
    prob.textContent = `${pct}%`;
    prob.style.color = isFraud ? "var(--red)" : "var(--blue)";

    // Model breakdown bars
    const mp = data.model_probabilities;

    animateBar("barRF", "valRF", mp.random_forest);
    animateBar("barLR", "valLR", mp.logistic_regression);
    animateBar("barXGB", "valXGB", mp.xgboost);

    // Show result
    resultCard.classList.remove("hidden");
}

function animateBar(barId, valId, probability) {
    const bar = document.getElementById(barId);
    const val = document.getElementById(valId);
    const pct = (probability * 100).toFixed(1);

    // Reset then animate
    bar.style.width = "0%";
    val.textContent = `${pct}%`;

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            bar.style.width = `${pct}%`;
        });
    });
}


// ── 3. Bulk CSV Upload ──────────────────────────────────────────────────────
const dropZone = document.getElementById("dropZone");
const csvInput = document.getElementById("csvFileInput");

// Click to browse
dropZone.addEventListener("click", () => csvInput.click());

// Drag events
dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) {
        uploadCSV(file);
    } else {
        showToast("Please upload a valid .csv file.");
    }
});

// File input change
csvInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) uploadCSV(file);
});

// CSV state for pagination
let csvPredictions = [];
const CSV_PAGE_SIZE = 15;
let csvCurrentPage = 1;

async function uploadCSV(file) {
    const loader = document.getElementById("csvLoader");
    const summaryEl = document.getElementById("csvSummary");
    const resultsWrapper = document.getElementById("csvResultsWrapper");

    // Reset
    summaryEl.classList.add("hidden");
    resultsWrapper.classList.add("hidden");
    loader.classList.remove("hidden");

    const formData = new FormData();
    formData.append("file", file);

    try {
        const res = await fetch(`${API_BASE}/api/predict-csv`, {
            method: "POST",
            body: formData,
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || `HTTP ${res.status}`);
        }

        const data = await res.json();
        csvPredictions = data.predictions;
        csvCurrentPage = 1;

        // Render summary
        const s = data.summary;
        summaryEl.innerHTML = `
            <div class="summary-stat">
                <span class="stat-value">${s.total.toLocaleString()}</span>
                <span class="stat-label">Total Transactions</span>
            </div>
            <div class="summary-stat">
                <span class="stat-value" style="color: var(--red)">${s.fraud_count.toLocaleString()}</span>
                <span class="stat-label">Fraud Detected</span>
            </div>
            <div class="summary-stat">
                <span class="stat-value" style="color: var(--red)">${s.fraud_percentage}%</span>
                <span class="stat-label">Fraud Rate</span>
            </div>
            <div class="summary-stat">
                <span class="stat-value" style="color: var(--gold)">${(s.avg_ensemble_confidence * 100).toFixed(1)}%</span>
                <span class="stat-label">Avg Confidence</span>
            </div>
        `;

        // Render table
        renderCSVPage();

        loader.classList.add("hidden");
        summaryEl.classList.remove("hidden");
        resultsWrapper.classList.remove("hidden");

        showToast(`Analyzed ${s.total} transactions successfully!`, "success");
    } catch (err) {
        loader.classList.add("hidden");
        showToast(`CSV upload failed: ${err.message}`);
        console.error("CSV error:", err);
    }
}

function renderCSVPage() {
    const tbody = document.getElementById("csvResultsBody");
    const pagination = document.getElementById("csvPagination");

    const totalPages = Math.ceil(csvPredictions.length / CSV_PAGE_SIZE);
    const start = (csvCurrentPage - 1) * CSV_PAGE_SIZE;
    const end = Math.min(start + CSV_PAGE_SIZE, csvPredictions.length);
    const pageData = csvPredictions.slice(start, end);

    // Build rows
    tbody.innerHTML = pageData.map((p) => {
        const isFraud = p.prediction === "FRAUD";
        const rowClass = isFraud ? "fraud-row" : "legit-row";
        return `
            <tr class="${rowClass}">
                <td>${p.row}</td>
                <td>$${p.amount.toFixed(2)}</td>
                <td>${(p.ensemble_probability * 100).toFixed(2)}%</td>
                <td>${isFraud ? "🔴 FRAUD" : "🟢 LEGIT"}</td>
            </tr>
        `;
    }).join("");

    // Build pagination
    if (totalPages <= 1) {
        pagination.innerHTML = "";
        return;
    }

    let paginationHTML = "";

    // Previous button
    if (csvCurrentPage > 1) {
        paginationHTML += `<button onclick="goToCSVPage(${csvCurrentPage - 1})">‹</button>`;
    }

    // Page numbers (show max 7 pages around current)
    const maxVisible = 7;
    let startPage = Math.max(1, csvCurrentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage + 1 < maxVisible) {
        startPage = Math.max(1, endPage - maxVisible + 1);
    }

    if (startPage > 1) {
        paginationHTML += `<button onclick="goToCSVPage(1)">1</button>`;
        if (startPage > 2) paginationHTML += `<button disabled>…</button>`;
    }

    for (let i = startPage; i <= endPage; i++) {
        const active = i === csvCurrentPage ? "active" : "";
        paginationHTML += `<button class="${active}" onclick="goToCSVPage(${i})">${i}</button>`;
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) paginationHTML += `<button disabled>…</button>`;
        paginationHTML += `<button onclick="goToCSVPage(${totalPages})">${totalPages}</button>`;
    }

    // Next button
    if (csvCurrentPage < totalPages) {
        paginationHTML += `<button onclick="goToCSVPage(${csvCurrentPage + 1})">›</button>`;
    }

    pagination.innerHTML = paginationHTML;
}

// Global function for pagination buttons
window.goToCSVPage = function (page) {
    csvCurrentPage = page;
    renderCSVPage();

    // Scroll table into view
    document.getElementById("csvResultsWrapper").scrollIntoView({
        behavior: "smooth",
        block: "nearest",
    });
};
