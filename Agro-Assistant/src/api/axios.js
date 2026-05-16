// FIX: src/api/axios.js was a dead duplicate of src/utils/api.js with a
// hardcoded baseURL (http://localhost:5000/api) and no auth token injection.
// Any component accidentally importing from here would silently break auth.
// This file now re-exports the canonical API client so any legacy import
// still works correctly.
export { default, getAuthErrorMessage } from "../utils/api";
