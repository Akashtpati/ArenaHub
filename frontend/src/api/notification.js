import axios from 'axios';

const API_URL = 'http://localhost:8080/api/notifications';

const authHeader = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user && user.token) {
    return { Authorization: 'Bearer ' + user.token };
  } else {
    return {};
  }
};

export const getMyNotifications = () => {
    return axios.get(API_URL, { headers: authHeader() });
};

export const markAsRead = (id) => {
    return axios.patch(`${API_URL}/${id}/read`, {}, { headers: authHeader() });
};

export const markAllAsRead = () => {
    return axios.patch(`${API_URL}/read-all`, {}, { headers: authHeader() });
};
