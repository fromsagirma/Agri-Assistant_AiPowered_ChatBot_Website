import API from "../utils/api";

// SIGN IN
export const signIn = async (data) => {
    const res = await API.post("/auth/signin", data);
    return res.data;
};

// SIGN UP
export const signUp = async (data) => {
    const res = await API.post("/auth/signup", data);
    return res.data;
};

// ✅ GET CURRENT USER (THIS FIXES YOUR ERROR)
export const getMe = async () => {
    const res = await API.get("/auth/me");
    return res.data;
};

// GOOGLE LOGIN
export const googleLogin = async (token) => {
    const res = await API.post("/auth/google", { token });
    return res.data;
};
