// lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app';

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  let token = localStorage.getItem('google_access_token');

  // Робимо перший запит
  let response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  // Якщо зловили 401 (токен протух)
  if (response.status === 401) {
    console.log('Токен протух, пробуємо оновити...');
    
    try {
      const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
        headers: {
          Authorization: `Bearer ${token}`, // Відправляємо старий токен, бек знайде юзера і рефрешне
        },
      });

      if (!refreshRes.ok) {
        throw new Error('Не вдалося оновити токен');
      }

      const data = await refreshRes.json();
      
      // Зберігаємо новий токен
      localStorage.setItem('google_access_token', data.accessToken);
      token = data.accessToken;

      // Повторюємо оригінальний запит з новим токеном
      response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error('Критична помилка авторизації, викидаємо на логін', error);
      localStorage.removeItem('google_access_token');
      window.location.href = '/'; // Викидаємо на головну
      return null;
    }
  }

  return response;
}