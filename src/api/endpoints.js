import client, { getApiBase } from './client';

// One function per backend endpoint. Every page imports from here instead
// of calling axios directly, so the URL map lives in exactly one place.
export async function login(email, password) {
  const base = getApiBase();
  if (!base) throw { message: 'API base URL set nahi hai.', hint: 'Top bar me apna backend ka URL daalo.' };
  const res = await client.post('/api/auth/login/', { email, password }, { auth: false });
  return res.data;
}
export const logout = (refresh) => client.post('/api/auth/logout/', { refresh }).then((r) => r.data);

export const getDashboard = () => client.get('/api/dashboard/').then((r) => r.data);
export const getMyWork = () => client.get('/api/me/work/').then((r) => r.data);

export const listProjects = () => client.get('/api/projects/').then((r) => r.data);
export const getProject = (id) => client.get(`/api/projects/${id}/`).then((r) => r.data);
export const createProject = (body) => client.post('/api/projects/', body).then((r) => r.data);
export const deleteProject = (id) => client.delete(`/api/projects/${id}/`).then((r) => r.data);
export const getProjectTeam = (id) => client.get(`/api/projects/${id}/team/`).then((r) => r.data);
export const assignTeamLeaders = (id, ids) =>
  client.post(`/api/projects/${id}/team-leaders/`, { team_leaders: ids }).then((r) => r.data);
export const removeTeamLeader = (id, userId) =>
  client.delete(`/api/projects/${id}/team-leaders/${userId}/`).then((r) => r.data);
export const getProjectActivity = (id) => client.get(`/api/projects/${id}/activity/`).then((r) => r.data);
// Project-level files (PDF, docs, images...) ride on the project itself —
// there's no separate /attachments/ route for projects like there is for
// tasks. Only Super Admin/Admin can write here (ProjectWritePermission).
export const uploadProjectFiles = (id, formData) => client.patch(`/api/projects/${id}/`, formData).then((r) => r.data);
export const removeProjectFiles = (id, ids) => client.patch(`/api/projects/${id}/`, { remove_attachment_ids: ids }).then((r) => r.data);

export const listProjectTasks = (projectId) => client.get(`/api/projects/${projectId}/tasks/`).then((r) => r.data);
export const createTask = (projectId, body) => client.post(`/api/projects/${projectId}/tasks/`, body).then((r) => r.data);
export const getTask = (id) => client.get(`/api/tasks/${id}/`).then((r) => r.data);
export const updateTask = (id, body) => client.patch(`/api/tasks/${id}/`, body).then((r) => r.data);
export const deleteTask = (id) => client.delete(`/api/tasks/${id}/`).then((r) => r.data);
export const getTaskActivity = (id) => client.get(`/api/tasks/${id}/activity/`).then((r) => r.data);

export const listComments = (taskId) => client.get(`/api/tasks/${taskId}/comments/`).then((r) => r.data);
export const addComment = (taskId, body) => client.post(`/api/tasks/${taskId}/comments/`, body).then((r) => r.data);
export const deleteComment = (id) => client.delete(`/api/comments/${id}/`).then((r) => r.data);

export const listAttachments = (taskId) => client.get(`/api/tasks/${taskId}/attachments/`).then((r) => r.data);
// IMPORTANT: no explicit Content-Type header here. For a FormData body the
// browser must set "multipart/form-data; boundary=..." itself — setting the
// header by hand drops the boundary and the backend can't parse the upload.
export const uploadAttachments = (taskId, formData) =>
  client.post(`/api/tasks/${taskId}/attachments/`, formData).then((r) => r.data);
export const deleteAttachment = (id) => client.delete(`/api/attachments/${id}/`).then((r) => r.data);

export const getMe = () => client.get('/api/auth/me/').then((r) => r.data);

export const listUsers = (query = '') => client.get(`/api/users/${query}`).then((r) => r.data);
// Create/edit always go as multipart so the optional image field can ride
// along with the rest of the fields in the same request. No explicit
// Content-Type here either, for the same boundary reason as above.
export const createUser = (formData) => client.post('/api/users/', formData).then((r) => r.data);
export const updateUser = (id, formData) => client.patch(`/api/users/${id}/`, formData).then((r) => r.data);
export const activateUser = (id) => client.post(`/api/users/${id}/activate/`).then((r) => r.data);
export const deactivateUser = (id) => client.post(`/api/users/${id}/deactivate/`).then((r) => r.data);
export const restoreUser = (id) => client.put(`/api/users/${id}/restore/`).then((r) => r.data);

export const sendOtp = (email) => client.post('/api/auth/send-otp/', { email }, { auth: false }).then((r) => r.data);
export const verifyOtp = (email, otp) => client.post('/api/auth/verify-otp/', { email, otp }, { auth: false }).then((r) => r.data);
export const forgotPassword = (email) => client.post('/api/auth/forgot-password/', { email }, { auth: false }).then((r) => r.data);
export const resetPassword = (email, otp, new_password) =>
  client.post('/api/auth/reset-password/', { email, otp, new_password }, { auth: false }).then((r) => r.data);
export const changePassword = (old_password, new_password) =>
  client.post('/api/auth/change-password/', { old_password, new_password }).then((r) => r.data);


export const listProfiles = () => client.get('/api/profiles/').then((r) => r.data);
export const createProfile = (name) => client.post('/api/profiles/', { name }).then((r) => r.data);
export const deleteProfile = (id) => client.delete(`/api/profiles/${id}/`).then((r) => r.data);

export const listLookups = (category) => client.get(`/api/lookups/?category=${category}`).then((r) => r.data);
export const createLookup = (category, name) => client.post('/api/lookups/', { category, name }).then((r) => r.data);
export const deleteLookup = (id) => client.delete(`/api/lookups/${id}/`).then((r) => r.data);
