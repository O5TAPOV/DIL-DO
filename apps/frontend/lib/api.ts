// lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app';

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('dil_app_token');

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  // Якщо отримали 401, значить наш внутрішній токен або Google-акаунт (безнадійно) протух.
  // Бекенд сам менеджить гуглівські токени, тому тут відразу викидаємо на логін
  if (response.status === 401) {
    console.error('Критична помилка авторизації, викидаємо на логін');
    localStorage.removeItem('dil_app_token');
    window.location.href = '/';
    return null;
  }

  return response;
}