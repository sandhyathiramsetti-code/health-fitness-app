/* ================= AUTH ================= */

let isLogin = true;

function toggleMode() {
  isLogin = !isLogin;

  document.getElementById("formTitle").innerText = isLogin ? "Login" : "Sign Up";
  document.getElementById("authBtn").innerText = isLogin ? "Login" : "Sign Up";

  document.getElementById("toggleText").innerHTML = isLogin
    ? `Don't have an account? <span onclick="toggleMode()">Sign Up</span>`
    : `Already have an account? <span onclick="toggleMode()">Login</span>`;
}

function handleAuth() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!email || !password) {
    alert("Fill all fields");
    return;
  }

  let users = JSON.parse(localStorage.getItem("users")) || [];

  if (isLogin) {
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
      localStorage.setItem("currentUser", JSON.stringify(user));
      window.location.href = "dashboard.html";
    } else {
      alert("Invalid credentials");
    }

  } else {
    const exists = users.find(u => u.email === email);

    if (exists) {
      alert("User already exists");
      return;
    }

    const newUser = {
      id: Date.now().toString(),
      email,
      password
    };

    users.push(newUser);
    localStorage.setItem("users", JSON.stringify(users));

    alert("Signup successful! Please login.");
    toggleMode();
  }
}


/* ================= USER SESSION ================= */

const currentUser = JSON.parse(localStorage.getItem("currentUser"));

// Protect dashboard & progress pages
if (!currentUser && (
  window.location.pathname.includes("dashboard.html") ||
  window.location.pathname.includes("progress.html") ||
  window.location.pathname.includes("log.html")
)) {
  window.location.href = "login.html";
}


/* ================= GREETING ================= */

function typeGreeting(text, elementId) {
  let i = 0;

  function typing() {
    if (i < text.length) {
      document.getElementById(elementId).innerHTML += text.charAt(i);
      i++;
      setTimeout(typing, 40);
    }
  }

  typing();
}

if (currentUser && document.getElementById("greeting")) {
  const name = currentUser.email.split("@")[0];
  typeGreeting("Good Morning, " + name, "greeting");
}


/* ================= DASHBOARD ================= */

function loadTodayData() {
  if (!currentUser) return;

  const activities = JSON.parse(localStorage.getItem("activities")) || [];
  const today = new Date().toISOString().split("T")[0];

  const todayData = activities.find(
    a => a.user_id === currentUser.id && a.activity_date === today
  );

  if (todayData) {
    document.getElementById("water").innerText =
      (todayData.water_ml / 1000).toFixed(1) + " L";

    document.getElementById("calories").innerText =
      todayData.calories_burned + " kcal";
  }
}

if (window.location.pathname.includes("dashboard.html")) {
  loadTodayData();
}


/* ================= NAVIGATION ================= */

function goToLog() {
  window.location.href = "log.html";
}

function goToProgress() {
  window.location.href = "progress.html";
}

function goBack() {
  window.location.href = "dashboard.html";
}

function logout() {
  localStorage.removeItem("currentUser");
  window.location.href = "login.html";
}


/* ================= SAVE ACTIVITY ================= */

function saveActivity(e) {
  e.preventDefault();

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  let activities = JSON.parse(localStorage.getItem("activities")) || [];
  const today = new Date().toISOString().split("T")[0];

  const newData = {
    user_id: currentUser.id,
    activity_date: today,
    steps: parseInt(document.getElementById("steps").value) || 0,
    calories_burned: parseInt(document.getElementById("calories").value) || 0,
    water_ml: parseInt(document.getElementById("water").value) || 0,
    workout_type: document.getElementById("workoutType").value,
    workout_duration_min: parseInt(document.getElementById("duration").value) || 0,
    workout_intensity: document.getElementById("intensity").value,
    workout_notes: document.getElementById("notes").value,
  };

  const index = activities.findIndex(
    a => a.user_id === currentUser.id && a.activity_date === today
  );

  if (index !== -1) {
    activities[index] = newData; // update
  } else {
    activities.push(newData); // insert
  }

  localStorage.setItem("activities", JSON.stringify(activities));

  alert("Activity Saved ✅");
  window.location.href = "dashboard.html";
}


/* ================= PROGRESS PAGE ================= */

if (window.location.pathname.includes("progress.html")) {
  loadProgress();
}

function loadProgress() {
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  const activities = JSON.parse(localStorage.getItem("activities")) || [];

  const last7Days = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);

    const dateStr = d.toISOString().split("T")[0];

    const found = activities.find(
      a => a.user_id === currentUser.id && a.activity_date === dateStr
    );

    last7Days.push({
      date: dateStr,
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      steps: found ? found.steps : 0,
      calories: found ? found.calories_burned : 0,
      water: found ? found.water_ml : 0,
    });
  }

  renderComparison(last7Days);
  renderCharts(last7Days);
}


/* ================= COMPARISON ================= */

function renderComparison(data) {
  const container = document.getElementById("comparison");

  if (!container) return; // ✅ prevents crash

  if (data.length < 2) {
    container.innerHTML = "Not enough data";
    return;
  }

  const today = data[data.length - 1];
  const yesterday = data[data.length - 2];

  function getChange(todayVal, yestVal) {
    if (yestVal === 0) return null;
    return Math.round(((todayVal - yestVal) / yestVal) * 100);
  }

  const metrics = [
    { label: "Steps", value: today.steps, change: getChange(today.steps, yesterday.steps) },
    { label: "Calories", value: today.calories, change: getChange(today.calories, yesterday.calories) },
    { label: "Water", value: (today.water / 1000).toFixed(1) + "L", change: getChange(today.water, yesterday.water) },
  ];

  container.innerHTML = metrics.map(m => `
    <div class="card">
      <h4>${m.label}</h4>
      <p>${m.value}</p>
      <small style="color:${m.change > 0 ? '#22c55e' : '#ef4444'}">
        ${m.change === null ? "Not enough data" : (m.change > 0 ? "+" : "") + m.change + "% vs yesterday"}
      </small>
    </div>
  `).join("");
}


/* ================= CHARTS ================= */

function renderCharts(data) {
  const labels = data.map(d => d.day);

  const stepsData = data.map(d => d.steps);
  const caloriesData = data.map(d => d.calories);
  const waterData = data.map(d => d.water);

  // Destroy old charts (important fix)
  if (window.stepsChart) window.stepsChart.destroy();
  if (window.caloriesChart) window.caloriesChart.destroy();

  window.stepsChart = new Chart(document.getElementById("stepsChart"), {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Steps",
        data: stepsData,
        tension: 0.4,
        fill: true,
        borderWidth: 2
      }]
    },
    options: {
      plugins: {
        legend: { display: false }
      }
    }
  });

  window.caloriesChart = new Chart(document.getElementById("caloriesChart"), {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Calories",
          data: caloriesData,
          borderWidth: 1
        },
        {
          label: "Water (ml)",
          data: waterData,
          borderWidth: 1
        }
      ]
    }
  });
}

function saveProfile(e) {
  e.preventDefault();

  const weight = document.getElementById("weight").value;
  const height = document.getElementById("height").value;

  const bmi = (weight / ((height / 100) ** 2)).toFixed(2);

  localStorage.setItem("profile", JSON.stringify({ weight, height, bmi }));

  document.getElementById("bmiResult").innerText = "Your BMI: " + bmi;
}

function loadGoals() {
  const container = document.getElementById("goalsBox");

  const goals = {
    steps: 8000,
    water: 2500,
    calories: 500
  };

  const activities = JSON.parse(localStorage.getItem("activities")) || [];
  const today = new Date().toISOString().split("T")[0];

  const todayData = activities.find(a => a.activity_date === today);

  const stepsDone = todayData ? todayData.steps : 0;
  const waterDone = todayData ? todayData.water_ml : 0;
  const caloriesDone = todayData ? todayData.calories_burned : 0;

  function getStatus(done, goal) {
    const percent = (done / goal) * 100;

    if (percent >= 100) return { text: "Completed ✅", cls: "good" };
    if (percent >= 60) return { text: "Almost There ⚡", cls: "avg" };
    return { text: "Needs Improvement ❗", cls: "bad" };
  }

  const data = [
    {
      label: "🚶 Steps",
      goal: goals.steps,
      done: stepsDone
    },
    {
      label: "💧 Water",
      goal: goals.water,
      done: waterDone
    },
    {
      label: "🔥 Calories",
      goal: goals.calories,
      done: caloriesDone
    }
  ];

  container.innerHTML = data.map(item => {
    const status = getStatus(item.done, item.goal);

    return `
      <div class="card">
        <h4>${item.label}</h4>
        <p>${item.done} / ${item.goal}</p>
        <div class="badge ${status.cls}">${status.text}</div>
      </div>
    `;
  }).join("");
}

if (window.location.pathname.includes("goals.html")) {
  loadGoals();
}

function loadHistory() {
  const activities = JSON.parse(localStorage.getItem("activities")) || [];

  const container = document.getElementById("historyList");

  container.innerHTML = activities.map(a => `
    <div class="card">
      <h4>${a.activity_date}</h4>
      <p>Steps: ${a.steps}</p>
      <p>Calories: ${a.calories_burned}</p>
      <p>Water: ${a.water_ml} ml</p>
    </div>
  `).join("");
}

if (window.location.pathname.includes("history.html")) {
  loadHistory();
}

function loadInsights() {
  const activities = JSON.parse(localStorage.getItem("activities")) || [];
  const container = document.getElementById("insightsBox");

  if (activities.length === 0) {
    container.innerHTML = "<p>No data available</p>";
    return;
  }

  const latest = activities[activities.length - 1];

  let tips = [];

  if (latest.steps < 5000) {
    tips.push("🚶 Try to walk more (at least 8k steps)");
  }

  if (latest.water_ml < 2000) {
    tips.push("💧 Drink more water");
  }

  if (latest.calories_burned < 300) {
    tips.push("🔥 Increase activity level");
  }

  container.innerHTML = tips.map(t => `
    <div class="card">
      <p>${t}</p>
    </div>
  `).join("");
}

if (window.location.pathname.includes("insights.html")) {
  loadInsights();
}

function goToProfile() {
  window.location.href = "profile.html";
}

function goToGoals() {
  window.location.href = "goals.html";
}

function goToHistory() {
  window.location.href = "history.html";
}

function goToInsights() {
  window.location.href = "insights.html";
}