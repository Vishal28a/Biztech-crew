// ===== CONFIG =====
const API_BASE = "http://localhost:4567"; // change when deploying

// ===== UTILITIES =====
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = "toast show " + (type === "error" ? "toast-error" : "toast-success");
  setTimeout(() => {
    toast.className = "toast hidden";
  }, 2500);
}

function setButtonLoading(button, isLoading) {
  if (!button) return;
  if (isLoading) {
    button.classList.add("loading");
    button.disabled = true;
  } else {
    button.classList.remove("loading");
    button.disabled = false;
  }
}

function validateChecklist(form) {
  const checkboxes = form.querySelectorAll("input[name='checklist']:checked");
  return checkboxes.length >= 2; // require at least cooked fresh + stored covered
}

function collectChecklistValues(form) {
  return Array.from(form.querySelectorAll("input[name='checklist']:checked")).map(
    (c) => c.value
  );
}

// ===== HOME DONATION FORM =====
(function initHomeForm() {
  const form = document.getElementById("homeDonationForm");
  if (!form) return;

  const statusSpan = document.getElementById("homeDonationStatus");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusSpan.textContent = "";

    if (!validateChecklist(form)) {
      showToast("Please tick at least two safety checks.", "error");
      return;
    }

    const cookedTime = Number(form.homeCookedTime.value);
    if (cookedTime < 0 || cookedTime > 24) {
      showToast("Cooked time must be between 0 and 24 hours.", "error");
      return;
    }

    const payload = {
      donorType: "HOME",
      name: form.homeName.value.trim(),
      phone: form.homePhone.value.trim(),
      dishName: form.homeDish.value.trim(),
      cookedTime: cookedTime,
      photoUrl: form.homePhotoUrl.value.trim(),
      checklist: collectChecklistValues(form),
    };

    const submitBtn = form.querySelector("button[type='submit']");
    setButtonLoading(submitBtn, true);

    try {
      const res = await fetch(API_BASE + "/api/home-donation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      statusSpan.textContent = `${data.status} - ${data.reason}`;
      statusSpan.className =
        "status-text " + (data.status === "APPROVED" ? "status-approved" : "status-rejected");
      showToast("Home donation submitted: " + data.status);
      if (data.status === "APPROVED") form.reset();
    } catch (err) {
      console.error(err);
      showToast("Failed to submit donation.", "error");
    } finally {
      setButtonLoading(submitBtn, false);
    }
  });
})();

// ===== RESTAURANT DONATION FORM =====
(function initRestaurantForm() {
  const form = document.getElementById("restaurantDonationForm");
  if (!form) return;

  const statusSpan = document.getElementById("restaurantDonationStatus");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusSpan.textContent = "";

    if (!validateChecklist(form)) {
      showToast("Please tick at least two safety checks.", "error");
      return;
    }

    const cookedTime = Number(form.restCookedTime.value);
    const quantity = Number(form.restQuantity.value);
    if (cookedTime < 0 || cookedTime > 24) {
      showToast("Cooked / packed time must be between 0 and 24 hours.", "error");
      return;
    }
    if (quantity <= 0) {
      showToast("Quantity must be at least 1 serving.", "error");
      return;
    }

    const payload = {
      donorType: "RESTAURANT",
      name: form.restName.value.trim(),
      phone: form.restPhone.value.trim(),
      dishName: form.restDish.value.trim(),
      cookedTime: cookedTime,
      photoUrl: form.restPhotoUrl.value.trim(),
      quantity: quantity,
      closingTime: form.restClosingTime.value,
      checklist: collectChecklistValues(form),
    };

    const submitBtn = form.querySelector("button[type='submit']");
    setButtonLoading(submitBtn, true);

    try {
      const res = await fetch(API_BASE + "/api/restaurant-donation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      statusSpan.textContent = `${data.status} - ${data.reason}`;
      statusSpan.className =
        "status-text " + (data.status === "APPROVED" ? "status-approved" : "status-rejected");
      showToast("Restaurant donation submitted: " + data.status);
      if (data.status === "APPROVED") form.reset();
    } catch (err) {
      console.error(err);
      showToast("Failed to submit donation.", "error");
    } finally {
      setButtonLoading(submitBtn, false);
    }
  });
})();

// ===== NGO DASHBOARD =====
(async function initNgoDashboard() {
  const container = document.getElementById("ngoDonationsList");
  if (!container) return;

  async function loadDonations() {
    container.innerHTML = "<p>Loading donations...</p>";
    try {
      const res = await fetch(API_BASE + "/api/donations");
      const data = await res.json();
      renderNgoDonations(container, data);
    } catch (err) {
      console.error(err);
      container.innerHTML = "<p>Failed to load donations.</p>";
    }
  }

  function renderNgoDonations(container, donations) {
    if (!donations || donations.length === 0) {
      container.innerHTML = "<p>No donations available yet.</p>";
      return;
    }

    container.innerHTML = "";
    donations.forEach((d) => {
      const card = document.createElement("div");
      card.className = "donation-card";

      card.innerHTML = `
        <div>
          <span class="badge status ${d.status.toLowerCase()}">${d.status}</span>
          <span class="badge type-${d.donorType.toLowerCase()}">${d.donorType}</span>
        </div>
        <h3>${d.dishName || "Food item"}</h3>
        <div class="donation-meta">
          Donor: ${d.name || "N/A"}<br>
          Cooked ${d.cookedTime}h ago • ${
        d.quantity ? d.quantity + " servings" : "Home portion"
      }<br>
          ${d.closingTime ? "Pickup before " + d.closingTime : ""}
        </div>
        <div class="donation-meta">Claimed by: ${
          d.claimedBy ? d.claimedBy : "Not claimed"
        }</div>
        <div class="form-actions" style="margin-top:0.4rem;">
          <button class="btn primary btn-claim" data-id="${d.id}">Claim</button>
          <button class="btn secondary btn-proof" data-id="${
            d.id
          }">Upload Pickup Proof</button>
        </div>
      `;

      container.appendChild(card);
    });

    container.querySelectorAll(".btn-claim").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const claimer = prompt("Enter NGO / volunteer name:");
        if (!claimer) return;
        setButtonLoading(btn, true);
        try {
          await fetch(API_BASE + "/api/claim", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ donationId: id, claimer }),
          });
          showToast("Donation claimed.");
          loadDonations();
        } catch (err) {
          console.error(err);
          showToast("Failed to claim donation.", "error");
        } finally {
          setButtonLoading(btn, false);
        }
      });
    });

    container.querySelectorAll(".btn-proof").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const proofUrl = prompt("Enter pickup proof URL (photo / doc):");
        if (!proofUrl) return;
        setButtonLoading(btn, true);
        try {
          await fetch(API_BASE + "/api/pickup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ donationId: id, proofUrl }),
          });
          showToast("Pickup proof uploaded.");
        } catch (err) {
          console.error(err);
          showToast("Failed to upload proof.", "error");
        } finally {
          setButtonLoading(btn, false);
        }
      });
    });
  }

  loadDonations();
})();

// ===== ADMIN DASHBOARD =====
(async function initAdmin() {
  const listContainer = document.getElementById("adminDonationsList");
  if (!listContainer) return;

  const statTotal = document.getElementById("statTotal");
  const statApproved = document.getElementById("statApproved");
  const statRejected = document.getElementById("statRejected");
  const statClaimed = document.getElementById("statClaimed");

  async function loadAdminData() {
    listContainer.innerHTML = "<p>Loading...</p>";
    try {
      const res = await fetch(API_BASE + "/api/admin/all");
      const data = await res.json();
      renderAdminDonations(data);
      updateStats(data);
    } catch (err) {
      console.error(err);
      listContainer.innerHTML = "<p>Failed to load data.</p>";
    }
  }

  function updateStats(donations) {
    const total = donations.length;
    const approved = donations.filter((d) => d.status === "APPROVED").length;
    const rejected = donations.filter((d) => d.status === "REJECTED").length;
    const claimed = donations.filter((d) => !!d.claimedBy).length;
    statTotal.textContent = total;
    statApproved.textContent = approved;
    statRejected.textContent = rejected;
    statClaimed.textContent = claimed;
  }

  function renderAdminDonations(donations) {
    if (!donations || donations.length === 0) {
      listContainer.innerHTML = "<p>No donations yet.</p>";
      return;
    }
    listContainer.innerHTML = "";
    donations.forEach((d) => {
      const card = document.createElement("div");
      card.className = "donation-card";
      card.innerHTML = `
        <div>
          <span class="badge status ${d.status.toLowerCase()}">${d.status}</span>
          <span class="badge type-${d.donorType.toLowerCase()}">${d.donorType}</span>
          <span class="badge">${d.id}</span>
        </div>
        <h3>${d.dishName || "Food item"}</h3>
        <div class="donation-meta">
          Donor: ${d.name || "N/A"} (${d.phone || "N/A"})<br>
          Cooked ${d.cookedTime}h ago • ${
        d.quantity ? d.quantity + " servings" : "Home portion"
      }<br>
          ${d.closingTime ? "Closing: " + d.closingTime + " • " : ""}Claimed by: ${
        d.claimedBy || "Not yet"
      }
        </div>
        <div class="donation-meta">
          Auto safety decision: ${d.autoDecision || "N/A"} • Reason: ${
        d.autoReason || "-"
      }<br>
          Pickup proof: ${d.pickupProof ? "Yes" : "No"}
        </div>
        <div class="form-actions" style="margin-top:0.4rem;">
          <button class="btn primary btn-approve" data-id="${d.id}">Approve</button>
          <button class="btn secondary btn-reject" data-id="${d.id}">Reject</button>
        </div>
      `;
      listContainer.appendChild(card);
    });

    listContainer.querySelectorAll(".btn-approve").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        setButtonLoading(btn, true);
        try {
          await fetch(API_BASE + "/api/admin/approve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ donationId: id }),
          });
          showToast("Donation approved.");
          loadAdminData();
        } catch (err) {
          console.error(err);
          showToast("Failed to approve.", "error");
        } finally {
          setButtonLoading(btn, false);
        }
      });
    });

    listContainer.querySelectorAll(".btn-reject").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const reason = prompt("Reason for rejection?");
        if (!reason) return;
        setButtonLoading(btn, true);
        try {
          await fetch(API_BASE + "/api/admin/reject", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ donationId: id, reason }),
          });
          showToast("Donation rejected.");
          loadAdminData();
        } catch (err) {
          console.error(err);
          showToast("Failed to reject.", "error");
        } finally {
          setButtonLoading(btn, false);
        }
      });
    });
  }

  loadAdminData();
})();
