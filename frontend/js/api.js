const API_BASE_URL = "http://localhost:3000/api";

function getAuthToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return null;
      }
    }
  } catch (e) {
   
  }
  return token;
}

function requireAuth() {
  const token = getAuthToken();
  if (!token) {
    window.location.href = "login.html?expired=1";
    return false;
  }
  return true;
}

function getAuthHeaders() {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function handleUnauthorized(status) {
  if (status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (!window.location.pathname.endsWith("login.html")) {
      window.location.href = "login.html?expired=1";
    }
  }
}

async function loginAPI(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Giriş başarısız. E-posta veya şifrenizi kontrol edin.");
  }

  if (data.token) {
    localStorage.setItem("token", data.token);
  }
  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }
  return data;
}

function logoutAPI() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}

async function createTicketAPI(ticketData) {
  const response = await fetch(`${API_BASE_URL}/tickets`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(ticketData)
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Destek bileti oluşturulamadı.");
  }
  return data;
}

async function getTicketsAPI() {
  const response = await fetch(`${API_BASE_URL}/tickets`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Biletler yüklenemedi.");
  }
  return data.tickets || data.data || [];
}

async function updateTicketStatusAPI(ticketId, status) {
  const response = await fetch(`${API_BASE_URL}/tickets/${ticketId}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ status })
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Bilet durumu güncellenemedi.");
  }
  return data;
}

async function getKPIAPI() {
  const response = await fetch(`${API_BASE_URL}/kpi`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "KPI verileri alınamadı.");
  }
  return data.kpi || data.data || data;
}

async function getSlaAlertsAPI() {
  const response = await fetch(`${API_BASE_URL}/sla/alerts`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "SLA uyarıları yüklenemedi.");
  }
  return data.alerts || data.tickets || data.data || (Array.isArray(data) ? data : []);
}

async function createChangeRequestAPI(crData) {
  const response = await fetch(`${API_BASE_URL}/change-requests`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(crData)
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Değişiklik talebi gönderilemedi.");
  }
  return data;
}

async function getChangeRequestsAPI() {
  const response = await fetch(`${API_BASE_URL}/change-requests`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Değişiklik talepleri listelenemedi.");
  }
  return data.changeRequests || data.change_requests || data.requests || data.data || (Array.isArray(data) ? data : []);
}

async function updateChangeRequestStatusAPI(id, status) {
  const response = await fetch(`${API_BASE_URL}/change-requests/${id}/status`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ status })
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || `Değişiklik talebi durumu (${status}) güncellenemedi.`);
  }
  return data;
}

async function getFeedbackResultsAPI() {
  const response = await fetch(`${API_BASE_URL}/feedback`, {
    method: "GET",
    headers: getAuthHeaders()
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Geri bildirim sonuçları alınamadı.");
  }
  return data;
}

async function submitFeedbackAPI(ticketNumber, feedbackData) {
  const response = await fetch(`${API_BASE_URL}/tickets/${ticketNumber}/feedback`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(feedbackData)
  });

  handleUnauthorized(response.status);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error?.message || "Memnuniyet anketi gönderilemedi.");
  }
  return data;
}