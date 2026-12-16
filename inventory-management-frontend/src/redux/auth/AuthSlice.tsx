import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../store";

export type Role = "Owner" | "Admin" | "Staff";

interface AuthState {
  username: string | null;
  role: Role | null;
  isAuthenticated: boolean;
}

interface LoginPayload {
  username: string;
  role: Role;
}

const isRole = (v: string | null): v is Role =>
  v === "Owner" || v === "Admin" || v === "Staff";

const storedToken = localStorage.getItem("token");
const storedUsername = localStorage.getItem("username");
const storedRole = localStorage.getItem("role");

const initialState: AuthState = {
  username: storedToken ? storedUsername : null,
  role: storedToken && isRole(storedRole) ? storedRole : null,
  isAuthenticated: Boolean(storedToken),
};


const AuthSlice = createSlice({
  name: "AuthSliceName",
  initialState,
  reducers: {
    LoginUser: (state, action: PayloadAction<LoginPayload>) => {
      state.username = action.payload.username;
      state.role = action.payload.role;
      state.isAuthenticated = true;
    },

    LogoutUser: (state) => {
      state.username = null;
      state.role = null;
      state.isAuthenticated = false;
    },
  },
});

export const { LoginUser, LogoutUser } = AuthSlice.actions;

export const selectUsername = (state: RootState) =>
  state.AuthSliceName.username;

export const selectRole = (state: RootState) =>
  state.AuthSliceName.role;

export const selectCanManage = (state: RootState) =>
  state.AuthSliceName.role === "Owner" || state.AuthSliceName.role === "Admin";

export const selectIsAuthenticated = (state: RootState) =>
  state.AuthSliceName.isAuthenticated;

export default AuthSlice.reducer;
