import api from "../utils/api";

export const sendMessage = async (message) => {
  const res = await api.post("/chat", { message }, { timeout: 180000 });
  return res.data.answer;
};

export const getHistory = async () => {
  const res = await api.get("/chat/history");
  return res.data;
};
