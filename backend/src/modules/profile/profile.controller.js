import { getProfile, updateProfile, changePassword } from "./profile.service.js";
import { broadcast } from "../events/events.js";

export const fetchProfile = async (req, res) => {
  res.status(200).json(await getProfile());
};

export const patchProfile = async (req, res) => {
  const profile = await updateProfile(req.body || {});
  broadcast("profile");
  res.status(200).json(profile);
};

export const setPassword = async (req, res) => {
  await changePassword(req.body || {});
  res.status(204).end();
};
